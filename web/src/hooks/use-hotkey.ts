import { useEffect, useRef } from 'react'

/**
 * Minimal keyboard shortcut hook.
 * Supports "mod+k" (Cmd on macOS / Ctrl elsewhere) and single keys like "escape".
 */
export function useHotkey(
  hotkey: string,
  handler: (event: KeyboardEvent) => void,
  enabled = true,
) {
  const handlerRef = useRef(handler)
  handlerRef.current = handler

  useEffect(() => {
    if (!enabled) return

    const keys = hotkey.toLowerCase().split('+')
    const key = keys[keys.length - 1]
    const needsMod = keys.includes('mod')

    function onKeyDown(event: KeyboardEvent) {
      const pressedKey = event.key.toLowerCase()
      if (pressedKey !== key) return
      if (needsMod && !(event.metaKey || event.ctrlKey)) return
      if (!needsMod && (event.metaKey || event.ctrlKey || event.altKey)) return

      handlerRef.current(event)
    }

    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [hotkey, enabled])
}
