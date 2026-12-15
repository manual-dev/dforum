# dforum

a most excellent and manually coded forum software.

## run

start the local server with:

```sh
npm start
```

then open <http://127.0.0.1:3030>.

## structure

- `src/framework` starts the HTTP server and combines the document with a view.
- `src/app/router.js` maps request paths to views.
- `src/app/Document` contains the shared HTML document and page views.
