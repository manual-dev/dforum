import LanguagePicker from './LanguagePicker/index.jsx'
import css from './style'

export default function Document({
  children,
  frameworkScript,
  browserScripts,
  documentStyles,
  pageStyles,
  locale,
  locales,
  liveTopics
}) {
  return (
    <html
      lang={locale}
      data-live={[...liveTopics].join(' ')}
    >
      <head>
        <meta charSet='utf-8' />
        <meta
          name='viewport'
          content='width=device-width, initial-scale=1'
        />
        <title>dforum</title>
      </head>
      <body>
        <main
          id='main'
          class={css.main}
          tabindex='-1'
        >
          {pageStyles.map((href) => (
            <link
              rel='stylesheet'
              href={href}
              key={href}
            />
          ))}
          {children}
          <LanguagePicker
            locale={locale}
            locales={locales}
          />
          {browserScripts.map((src) => (
            <script
              type='module'
              src={src}
              key={src}
            />
          ))}
        </main>
        <app-assets hidden>
          <link
            rel='stylesheet'
            href='/public/style.css'
          />
          {documentStyles.map((href) => (
            <link
              rel='stylesheet'
              href={href}
              key={href}
            />
          ))}
          <script
            type='module'
            src={frameworkScript}
          />
        </app-assets>
      </body>
    </html>
  )
}
