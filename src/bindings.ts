// The rest of the game consumes the default action codes. Keep touch controls
// and labels in sync when the pilot chooses a different physical key.
export function createBindings(dialog: HTMLDialogElement) {
  const buttons = [...dialog.querySelectorAll<HTMLButtonElement>('button[data-shortcut]')]
  const labels = document.querySelectorAll<HTMLElement>('[data-shortcut]')
  const note = dialog.querySelector<HTMLElement>('#input-note')!
  const shortcuts = new Map<string, string>()
  let editing: HTMLButtonElement | undefined

  function refresh() {
    for (const label of labels) {
      const key = shortcuts.get(label.dataset.shortcut!)!
      label.textContent = key.replace(/^(Key|Digit)/, '')
    }
    for (const button of buttons) {
      button.setAttribute('aria-pressed', String(button === editing))
      button.setAttribute('aria-label', 'Change ' + button.closest('div')!.textContent!.trim() + ' key')
    }
    note.textContent = editing ? 'Press a key or Esc to cancel.' : 'Select a key to change it.'
    if (editing) editing.textContent = '…'
  }

  function reset() {
    for (const button of buttons) {
      const action = button.dataset.shortcut!
      shortcuts.set(action, action)
    }
    editing = undefined
    refresh()
  }
  reset()
  for (const button of buttons) {
    button.onclick = () => {
      editing = editing === button ? undefined : button
      refresh()
    }
    button.onblur = () => {
      if (editing === button) {
        editing = undefined
        refresh()
      }
    }
  }
  dialog.querySelector<HTMLButtonElement>('#defaults')!.onclick = reset

  function resolve(code: string) {
    for (const [action, key] of shortcuts) if (key === code) return action
    return shortcuts.has(code) ? '' : code
  }

  function capture(event: KeyboardEvent) {
    if (!editing || event.code === 'Tab') return false
    event.preventDefault()
    const key = event.code
    if (key !== 'Escape') {
      if (!/^(Key[A-Z]|Digit\d|Space|Home)$/.test(key) || key === 'KeyM' || key === 'KeyK') {
        note.textContent = 'Use A–Z (except K, M), 0–9, Home or Space.'
        return true
      }
      const action = editing.dataset.shortcut!
      const other = resolve(key)
      if (shortcuts.has(other)) shortcuts.set(other, shortcuts.get(action)!)
      shortcuts.set(action, key)
    }
    editing = undefined
    refresh()
    return true
  }
  return { resolve, capture, refresh }
}
