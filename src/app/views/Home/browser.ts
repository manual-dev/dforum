import confetti from 'canvas-confetti'
import MarkdownIt from 'markdown-it'

const md = new MarkdownIt()

function cook(text) {
  const result = md.render(text)

  return result
}

const textArea = document.querySelector<HTMLTextAreaElement>('#text')

textArea?.addEventListener('input', () => {
  const text = textArea.value
  const html = cook(text)

  document.querySelector('#preview').innerHTML = html
})

function party() {
  confetti()
  console.log('party!')
  document.documentElement.dataset.party = 'ready'
}

document.querySelector('#party')?.addEventListener('click', party)

let count = 0
console.log(`home loads${count++}`)
