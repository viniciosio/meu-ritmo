import { useEffect, useRef, type RefObject } from 'react'

const FOCUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'

/** Stack of open overlays: only the topmost one reacts to Escape and keeps focus. */
const stack: HTMLElement[] = []

/**
 * Traps Tab focus inside `ref` while active, closes on Escape (topmost overlay only, even if focus
 * was lost to the body) and restores focus to the opener on close.
 */
export function useFocusTrap(ref: RefObject<HTMLElement | null>, active: boolean, onEscape?: () => void) {
  const escapeRef = useRef(onEscape)
  escapeRef.current = onEscape
  useEffect(() => {
    if (!active) return
    const node = ref.current
    if (!node) return
    stack.push(node)
    const previous = document.activeElement as HTMLElement | null
    const focusables = () => [...node.querySelectorAll<HTMLElement>(FOCUSABLE)].filter((el) => el.offsetParent !== null || el === document.activeElement)
    const initial = node.querySelector<HTMLElement>('[data-autofocus]') ?? focusables()[0] ?? node
    requestAnimationFrame(() => initial.focus({ preventScroll: true }))
    const isTop = () => stack[stack.length - 1] === node

    function onKey(e: KeyboardEvent) {
      if (!isTop()) return
      if (e.key === 'Escape' && escapeRef.current) {
        e.stopPropagation()
        escapeRef.current()
        return
      }
      if (e.key !== 'Tab') return
      const list = focusables()
      if (!list.length) {
        e.preventDefault()
        node!.focus()
        return
      }
      const first = list[0]
      const last = list[list.length - 1]
      const inside = node!.contains(document.activeElement)
      if (!inside) {
        e.preventDefault()
        first.focus()
      } else if (e.shiftKey && document.activeElement === first) {
        e.preventDefault()
        last.focus()
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault()
        first.focus()
      }
    }
    // Focus can drop to <body> when the focused element unmounts; bring it back into the overlay.
    function onFocusOut(e: FocusEvent) {
      if (!isTop()) return
      const next = e.relatedTarget as Node | null
      if (next === null) requestAnimationFrame(() => document.activeElement === document.body && node!.focus({ preventScroll: true }))
    }
    document.addEventListener('keydown', onKey)
    node.addEventListener('focusout', onFocusOut)
    return () => {
      document.removeEventListener('keydown', onKey)
      node.removeEventListener('focusout', onFocusOut)
      const i = stack.lastIndexOf(node)
      if (i >= 0) stack.splice(i, 1)
      if (previous && document.contains(previous)) previous.focus({ preventScroll: true })
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active])
}

let lockCount = 0
/** Reference-counted body scroll lock (nested overlays). */
export function useScrollLock(active: boolean) {
  useEffect(() => {
    if (!active) return
    lockCount++
    document.body.style.overflow = 'hidden'
    return () => {
      lockCount--
      if (lockCount === 0) document.body.style.overflow = ''
    }
  }, [active])
}
