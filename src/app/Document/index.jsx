export default function Document({ children }) {
  return (
    <html lang='en'>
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
      </head>
      <body>
        <main id='main'>{children}</main>
      </body>
    </html>
  )
}
