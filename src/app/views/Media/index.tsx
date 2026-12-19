import { publish, subscribe } from '#live'
import { deleteMedia, listMedia, saveMedia } from '#media'

function formatBytes(bytes: number): string {
  if (bytes < 1024) {
    return `${bytes} B`
  }

  if (bytes < 1024 * 1024) {
    return `${(bytes / 1024).toFixed(1)} KB`
  }

  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`
}

async function uploadImage({
  data
}: {
  data: Record<string, FormDataEntryValue | FormDataEntryValue[]>
}) {
  const raw = Array.isArray(data.file) ? data.file : [data.file]
  const files = raw.filter(
    (entry): entry is File =>
      entry instanceof File && entry.size > 0
  )

    if (!files.length) {
      return
    }

    await Promise.all(files.map((file) => saveMedia({ file })))
    publish('media')
  }

  async function removeImage({
    data
  }: {
    data: Record<string, FormDataEntryValue | FormDataEntryValue[]>
  }) {
    const id = Number(data.id)

    if (!Number.isInteger(id) || id <= 0) {
      return
    }

    await deleteMedia(id)
    publish('media')
  }

  export default () => {
    subscribe('media')

    const items = listMedia()

    return (
      <section class='media-demo'>
        <header class='media-header'>
          <p>
            <a href='/'>← home</a>
          </p>
          <h1>media library demo</h1>
          <p class='media-subtitle'>
            Upload JPEG, PNG, WebP, or AVIF images (up to 10 MB). Files
            are deduplicated by SHA-256, converted to responsive AVIF
            variants with sharp, and streamed from disk.
          </p>
        </header>

        <form
          action={uploadImage}
          enctype='multipart/form-data'
          class='media-upload-form'
        >
          <label class='media-dropzone'>
            <input
              type='file'
              name='file'
              accept='image/jpeg,image/png,image/webp,image/avif'
              multiple
              required
            />
            <span data-file-label>Choose images to upload</span>
          </label>
          <button type='submit'>upload image</button>
        </form>

        {items.length === 0 ? (
          <p class='media-empty'>
            No media uploaded yet. Upload an image above to see its
            generated AVIF variants and compression savings.
          </p>
        ) : (
          <div class='media-grid'>
            {items.map((item) => {
              const srcset = item.variants
                .map((variant) => `${variant.url} ${variant.width}w`)
                .join(', ')
              const largest = item.variants[item.variants.length - 1]
              const smallest = item.variants[0]

              return (
                <article
                  class='media-card'
                  key={item.id}
                >
                  {largest && (
                    <img
                      class='media-preview'
                      src={largest.url}
                      srcset={srcset}
                      sizes='(max-width: 720px) 100vw, 480px'
                      width={item.width}
                      height={item.height}
                      alt={item.filename}
                      loading='lazy'
                    />
                  )}

                  <div class='media-body'>
                    <div class='media-title-row'>
                      <h2>{item.filename}</h2>
                      <span class='media-meta'>
                        {item.width}×{item.height} ·{' '}
                        {formatBytes(item.size)} original
                      </span>
                    </div>

                    <p class='media-meta'>
                      {item.variants.length} AVIF variants
                      {smallest &&
                        ` (smallest: ${formatBytes(smallest.size)} at ${smallest.width}w)`}
                    </p>

                    <table class='media-variants'>
                      <thead>
                        <tr>
                          <th>width</th>
                          <th>size</th>
                          <th>savings</th>
                          <th>file</th>
                        </tr>
                      </thead>
                      <tbody>
                        {item.variants.map((variant) => {
                          const saved = Math.round(
                            (1 - variant.size / item.size) * 100
                          )

                          return (
                            <tr key={variant.id}>
                              <td>
                                {variant.width}×{variant.height}
                              </td>
                              <td>{formatBytes(variant.size)}</td>
                              <td>{saved > 0 ? `-${saved}%` : `${saved}%`}</td>
                              <td>
                                <a
                                  href={variant.url}
                                  target='_blank'
                                  rel='noreferrer'
                                >
                                  {variant.width}w.avif
                                </a>
                              </td>
                            </tr>
                          )
                        })}
                      </tbody>
                    </table>

                    <div class='media-actions'>
                      <a
                        href={item.originalUrl}
                        class='media-link-button'
                      >
                        download original
                      </a>
                      <form action={removeImage}>
                        <input
                          type='hidden'
                          name='id'
                          value={item.id}
                        />
                        <button
                          type='submit'
                          class='media-delete-button'
                        >
                          delete
                        </button>
                      </form>
                    </div>
                  </div>
                </article>
              )
            })}
          </div>
        )}
      </section>
    )
  }
