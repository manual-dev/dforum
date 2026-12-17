import css from './style'

export default function Document({
  children,
  frameworkScript,
  browserScripts,
  styles,
  liveTopics
}) {
  return (
    <html
      lang='en'
      data-live={[...liveTopics].join(' ')}
    >
      <head>
        <meta charSet='utf-8' />
        <meta
          name='viewport'
          content='width=device-width, initial-scale=1'
        />
        <title>dforum</title>
        <link
          rel='stylesheet'
          href='/public/style.css'
        />
        {styles.map((href) => (
          <link
            rel='stylesheet'
            href={href}
            key={href}
          />
        ))}
      </head>
      <body>
        <script
          type='module'
          src={frameworkScript}
        />
        <main
          id='main'
          class={css.main}
        >
          {children}
        </main>
        {browserScripts.map((src) => (
          <script
            type='module'
            src={src}
            key={src}
          />
        ))}
      </body>
    </html>
  )
}
