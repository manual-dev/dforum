import confetti from 'canvas-confetti'

export function party() {
  confetti()
  document.documentElement.dataset.party = 'ready'
}
