# Linear Coach

Mobile-first Algebra 1 tutor for linear functions. Brayden takes a diagnostic, sees a skill map (mastered / shaky / not yet), then gets a short lesson, generated practice, and a mastery check on whatever is actually slipping.

It is an installable PWA. After one visit it works offline. Progress stays on the phone. If you paste a Google Apps Script URL into `src/config.ts`, every finished session is also posted to a spreadsheet.

Live site, after GitHub Pages is turned on: [https://rmckeown3.github.io/Linear-coach/](https://rmckeown3.github.io/Linear-coach/)

The repository's canonical name is `Linear-coach`, and GitHub Pages uses that casing in the path. The Vite base is `/Linear-coach/` so scripts, the manifest, and the service worker all match. Renaming the repo to lowercase `linear-coach` would publish at `/linear-coach/` and the base path would need to change with it.

## Run it locally

```bash
npm install
npm test
npm run dev
```

Open [http://localhost:5173/Linear-coach/](http://localhost:5173/Linear-coach/). The dev server uses the same `/Linear-coach/` base path as GitHub Pages.

```bash
npm run build
npm run preview
```

Preview is the installable build (service worker included). Dev mode does not register a service worker, so Chrome's install prompt shows up on the preview or the deployed site.

## Phone install (Android Chrome)

1. Open the deployed URL in Chrome.
2. Use the install banner, or the Chrome menu → **Install app** / **Add to Home screen**.
3. The installed app opens standalone, without the browser toolbar.

The manifest has `display: standalone`, 192 and 512 icons, a maskable icon, and a service worker with a fetch handler. The first visit caches the app. Later visits work offline.

## What he can do

- **Diagnostic.** One question from each linear-functions skill. He can close it and resume. Wrong answers are explained, not just marked.
- **Skill map.** Mastered, shaky, or not yet, from the last few answers.
- **Lesson, guided practice, mastery check.** Practice is generated, so the numbers change every time. Four of five on a mastery check locks the skill in.
- **5-minute session and practice test.** Both update the map.
- **Graphs.** Tap the grid or use the steppers to plot a line. Slope questions can be read off a graph.
- **Report for Dad.** Streak, time, level, per-skill scores, and the mistakes that keep showing up. Share uses the Web Share API, and copies the text if share isn't available.
- **Dark / light.** Toggle in the header. Big tap targets.

Equivalent answers count: `y = 2x + 3` and `y = 3 + 2x`, `1/2` and `0.5` and `-1/2` and `1/-2`, and proportional standard-form equations.

## Results spreadsheet for Dad

The phone keeps progress even if you skip this. To also collect results in a Sheet:

1. Create a Google Sheet.
2. **Extensions → Apps Script**.
3. Replace the default file with the contents of [`apps-script/Code.gs`](apps-script/Code.gs).
4. **Deploy → New deployment → Web app**.
   - Execute as: **Me**
   - Who has access: **Anyone**
5. Copy the web app URL.
6. Paste it into `src/config.ts`:

```ts
export const RESULTS_ENDPOINT = "https://script.google.com/macros/s/…/exec";
```

7. Commit and let GitHub Pages rebuild. Leave the string empty to disable sync.

The app `POST`s JSON as `text/plain` with `mode: "no-cors"`, which is what a GitHub Pages origin needs in order to reach Apps Script without a CORS preflight. If the phone is offline, the record waits in `localStorage` and is sent the next time the app opens online.

Each activity (diagnostic, practice, mastery check, test) adds one row to a **Results** sheet and one row per missed question to a **Mistakes** sheet. The script creates those sheets on the first post.

## Deploy

Pushes to `main` run [`.github/workflows/pages.yml`](.github/workflows/pages.yml), which tests, builds, and deploys with GitHub Actions.

The repo owner needs to flip one setting the first time:

**Settings → Pages → Build and deployment → Source: GitHub Actions**

Until that is set, the workflow can succeed at building and still have nowhere to publish. After it is set, the site is at `https://rmckeown3.github.io/Linear-coach/`.

## Scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | Local app at `/Linear-coach/` |
| `npm test` | Generators, answer checking, progress, sync, manifest |
| `npm run build` | Typecheck and production build |
| `npm run preview` | Serve the production build |
| `npm run icons` | Regenerate the PWA icons |
