# Oak Docs

A small reader for my own Markdown notes, online at https://docs.kasion.dev. Plain HTML, CSS and JavaScript, no build step.

The page asks Google Drive for the `.md` files in one public folder and shows them with [marked](https://marked.js.org), which lies next to the page (`marked-15.0.12.min.js`, MIT). Adding or removing a file in that folder changes the site at the next reload.

**Everything in that folder is public.** Anybody can read it, so private notes must not go there.

## Run

```bash
python3 -m http.server 8000
```

Open http://localhost:8000. If the list stays empty there, the Google key only allows the real address.

## Settings

At the top of `app.js`:

- `DRIVE_FOLDER_ID`: the Drive folder, shared as "anyone with the link"
- `DRIVE_API_KEY`: a Google API key. A page without a server cannot hide it, so in Google Cloud it must be limited to the Google Drive API and to the address `docs.kasion.dev`.

## Publish

GitHub Pages publishes the branch `master` by itself after every push. `package.json` is only there for the tests.

## Test

```bash
npm ci
npm test    # Node 22.22 or newer; the real page in jsdom with a pretended Google Drive
```
