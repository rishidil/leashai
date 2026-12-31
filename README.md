# LeashAI website

Plain HTML, CSS and JavaScript. No build step, no dependencies, no cookies.
The only third-party request is a waitlist signup, sent when someone submits it.
`public/` is what gets deployed, to
<https://rishidil.github.io/leashai/>.

| Path | What it is |
|---|---|
| `public/index.html` | The page. The demo's invented events live in the log table; the leash animation reads them from there. |
| `public/config.js` | The waitlist setting |
| `public/404.html` | Not-found page. Its URLs start with `/leashai/` because GitHub serves it at any depth. |
| `public/assets/` | Styles, script, social image, fonts and their licences |
| `tools/og.html` | Source of `public/assets/og.png` (screenshot it at 1200 × 630) |

## Waitlist

The form is on and posts to [Formspree](https://formspree.io), which stores the
addresses and emails each signup to the account owner. The Formspree project only
accepts submissions from `rishidil.github.io`, so the form can't be tested from
localhost; if the site moves to another domain, change it there too. The free plan
takes 50 submissions a month.

The endpoint is set in `public/config.js`:

```js
window.LEASH_WAITLIST_ENDPOINT = "https://your-form-service.example/f/abc123";
```

That one line enables the form and changes the button labels and the note. The
page then sends a `POST` with the field `email`, plus `message` if someone wrote one
(the Enterprise "Contact us" button opens that field), and shows success only when
the service answers with a 2xx status. An empty value, or anything that isn't
`https://`, keeps the form off.

The service must:

- accept `multipart/form-data` with an `email` field and an optional `message`;
- allow cross-origin requests from `https://rishidil.github.io` and send CORS headers;
- answer with a status code rather than a redirect to its own thank-you page.

To use another service, also change `connect-src` in the Content-Security-Policy
and the footer sentence in `public/index.html`, and the sentence shown under the
form in `public/assets/site.js`. Visitors without JavaScript keep seeing the form
as closed.

## Preview it

The page has to work under `/leashai/`, so serve it from a folder with that name:

```sh
mkdir -p /tmp/leash-preview && ln -sfn "$PWD/public" /tmp/leash-preview/leashai
python3 -m http.server 8000 -d /tmp/leash-preview   # http://localhost:8000/leashai/
```

## Deploy

`.github/workflows/pages.yml` deploys `public/` when `public/` changes on `main`, or
when run by hand. It needs GitHub Pages switched on once: Settings → Pages →
Source: **GitHub Actions**.

For a custom domain, update the `/leashai/` paths in `404.html` and the
`rishidil.github.io` URLs in the head of `index.html`.

## Fonts

Archivo and Martian Mono, both under the SIL Open Font License 1.1. The licence
texts are next to the files in `public/assets/fonts/`.

## Rights

© 2026 LeashAI. All rights reserved, except the fonts above.
