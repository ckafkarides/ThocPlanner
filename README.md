# Theatre Planner — Git & Vercel

This package is prepared for GitHub + Vercel deploy.

## Quick start

```bash
npm install
npm run build
npm run preview
```

## Git (new repository)

```powershell
git init
git add .
git commit -m "Initial commit"
git branch -M main
git remote add origin https://github.com/<user>/<repo>.git
git push -u origin main
```

## Vercel

- **Framework Preset:** Vite
- **Build Command:** `npm run build`
- **Output Directory:** `dist`
- **Production Branch:** `main` (or your chosen branch)

`vercel.json` is included to allow clean URLs (`/page` → `/page.html`).

Generated: 2025-11-08T09:52:29.203190Z
