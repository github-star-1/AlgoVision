import { useEffect, useState } from 'react'

const initial = { index: 0, playing: false, animate: false }

// 播放器只管理帧号。换输入或算法时由调用方重置，两路对比共用同一时钟。
export function usePlayer(last: number, pace = 720) {
  const [state, set] = useState(initial)
  const [speed, setSpeed] = useState(1)
  const interval = pace / speed

  useEffect(() => {
    if (!state.playing) return
    const timer = window.setTimeout(() => {
      set(s => {
        if (!s.playing) return s
        const index = Math.min(last, s.index + 1)
        return {index, playing: index < last, animate: true}
      })
    }, interval)
    return () => window.clearTimeout(timer)
  }, [state.playing, state.index, last, interval])

  function toggle() {
    set(s => {
      if (s.playing) return {...s, playing: false}
      if (s.index === last) return {...initial, playing: true}
      const index = s.index + 1
      return {index, playing: index < last, animate: true}
    })
  }

  function seek(to: number, step = false) {
    set({index: Math.max(0, Math.min(to, last)), playing: false, animate: step})
  }

  return {
    ...state, speed, setSpeed, last, seek, toggle,
    duration: state.animate ? Math.min(720, interval * 0.72) : 0,
    step: (delta: number) => seek(state.index + delta, true),
    pause: () => set(s => ({...s, playing: false})),
    replay: () => set({...initial, playing: true}),
    reset: () => set(initial),
  }
}
export type Player = ReturnType<typeof usePlayer>

export function useShortcuts(player: Player, enabled: boolean, focus: (value?: boolean) => void) {
  useEffect(() => {
    if (!enabled) return
    function key(e: KeyboardEvent) {
      if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey || e.isComposing || e.defaultPrevented || document.querySelector('dialog[open]')) return
      if (e.key === 'Escape') { focus(false); return }
      if (e.target instanceof HTMLElement && e.target.closest('select,textarea,input,[contenteditable=true]')) return
      switch (e.key.toLowerCase()) {
        case ' ':
          if (e.target instanceof HTMLButtonElement && e.target.matches(':focus-visible') && !e.target.classList.contains('play')) return
          if (!e.repeat) player.toggle()
          break
        case 'arrowleft': player.step(-1); break
        case 'arrowright': player.step(1); break
        case 'home':
        case 'r': player.reset(); break
        case 'end': player.seek(player.last); break
        case 'f': if (!e.repeat) focus(); break
        default: return
      }
      e.preventDefault()
    }
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  }, [enabled, player, focus])
}
