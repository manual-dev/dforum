const input = document.querySelector<HTMLInputElement>(
  '.media-upload-form input[type="file"]'
)
const label = document.querySelector('[data-file-label]')

input?.addEventListener('change', () => {
  const files = [...(input.files ?? [])]

    if (!label || !files.length) {
      return
    }

    if (files.length === 1) {
      const file = files[0]

      label.textContent = `${file.name} (${Math.round(file.size / 1024)} KB)`

      return
    }

    const totalKb = Math.round(
      files.reduce((sum, file) => sum + file.size, 0) / 1024
    )

    label.textContent = `${files.length} images selected (${totalKb} KB)`
  })
