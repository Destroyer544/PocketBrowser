# PocketBrowser

A browser-like web app that runs inside your browser. Static files on GitHub Pages; isolated mode adds an optional Cloudflare Worker.

## Run
Needs Node.js 22.

    npm install
    npm run dev
    npm run test
    npm run build

## Deploy
1. Push to the `main` branch of a GitHub repository.
2. In Settings → Pages, set Source to “GitHub Actions”.
3. The workflow tests, builds and publishes `dist`. It can also be run manually.

Before a production release, pin the workflow actions to reviewed commit SHAs.

## Security and limitations
- Frames use `sandbox="allow-scripts allow-forms"`. Sites get an opaque origin, so logins, cookies and many scripted sites will not work.
- An iframe sandbox is not a separate process or a remote browser.
- Many sites, including most search engines, refuse embedding. A page cannot reliably detect this: known cases show an error screen, others may stay blank, with “Open in new tab” underneath.
- Wikipedia is the default search for that reason.
- HTTP pages are blocked when the app is served over HTTPS.
- App data (tabs, bookmarks, history, settings) is in IndexedDB and can be cleared in Settings. Data your browser keeps for embedded sites is outside the app's reach.
- Links followed inside a page are not recorded. No analytics or tracking.
- Offline mode covers the app itself, not external sites.

## Isolated mode (Cloudflare)
The page stays on GitHub Pages. A small Worker (`worker/`) runs Chrome on Cloudflare, and you see it through Live View.

1. Push this repository to GitHub.
2. In the Cloudflare dashboard, go to Workers & Pages, create a Worker by importing the repository, and set the root directory to `worker`.
3. In the Worker’s settings, add a secret named `PASSWORD` with a long random value.
4. In PocketBrowser, open Settings, paste the Worker’s `https://….workers.dev` address, then enter the password.

From a computer you can instead run `npm install`, `npx wrangler deploy` and `npx wrangler secret put PASSWORD` in `worker/`.

The free plan allows about 10 browser minutes a day. Anyone with the password can use them. Sites see Cloudflare’s addresses, and some block or challenge them.

## Roadmap
Playwright tests with a local iframe test page, visual tab overview, editable start-page shortcuts, PNG app icons, mobile gestures.

License: MIT
