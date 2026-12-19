import LanguagePicker from '../LanguagePicker/index.tsx'

export default ({
  children,
  browserScripts,
  rootStylesheet,
  pageStylesheets,
  locale,
  locales,
  liveTopics
}) => {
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
          class='main'
          tabindex='-1'
        >
          {pageStylesheets.map((href) => (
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
          {rootStylesheet && (
            <link
              rel='stylesheet'
              href={rootStylesheet}
            />
          )}
        </app-assets>
      </body>
    </html>
  )
}
