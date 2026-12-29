# Aviva — Neurodivergent Life Assistant

Installable calm executive-function, focus, evidence-based workout, nutrition, and school companion — structured as a zero-build static PWA ready for GitHub and Vercel.

## Project Structure

```text
aviva-adhd-coach/
├── index.html              # App entry point & PWA registration
├── styles.css              # Themes, dark mode, calm surface styles
├── js/
│   ├── tailwind-config.js  # Tailwind color & font tokens
│   └── app.js              # Full client-side state, logic & views
├── icons/
│   ├── icon.svg
│   ├── icon-192.png
│   └── icon-512.png
├── manifest.json           # Home Screen PWA manifest
├── sw.js                   # Offline app-shell service worker
├── vercel.json             # Vercel headers & routing config
├── package.json            # Local preview script (no build step required)
└── .gitignore
```

## Deploy to GitHub + Vercel

1. Unzip and upload/push all files inside `aviva-adhd-coach/` to your GitHub repo.
2. In **Vercel**, import the repo:
   - **Framework Preset:** `Other`
   - **Build Command:** *(leave empty)*
   - **Output Directory:** `.` *(or leave empty)*
3. Click **Deploy** — it publishes in seconds with no build errors.
4. On iPhone Safari, open your Vercel URL → **Share** → **Add to Home Screen** to install as a standalone app.

## Local Testing

Run locally with any static server:
```bash
npx serve .
```
*(Opening `index.html` over `http://` instead of `file://` ensures `/styles.css`, `/js/app.js`, and the service worker load cleanly.)*
