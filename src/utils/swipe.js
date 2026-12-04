export function swipeStart(event) {
  if (event.isPrimary === false || (event.pointerType === 'mouse' && event.button !== 0)) return null
  return { x: event.clientX, y: event.clientY, t: Date.now(), id: event.pointerId }
}

export function isSwipe(start, event, portrait = false) {
  if (!start || start.id !== event.pointerId || Date.now() - start.t > 1500) return false
  const dx = Math.abs(event.clientX - start.x)
  const dy = Math.abs(event.clientY - start.y)
  return (dx >= 60 && dx >= dy * 1.5) || (portrait && dy >= 60 && dy >= dx * 1.5)
}
