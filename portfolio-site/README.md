# Manasvi Mittal: portfolio site

Static, zero-dependency site. All content lives in **`content.json`**; `build.mjs` turns it into plain HTML in `dist/`.

```
content.json        ← edit this (all text, metrics, links)
build.mjs           ← generator (Node 18+, no npm install needed)
static/             ← site.css, site.js, favicon.svg, og.png (copied into dist/)
dist/               ← the built site: index.html, work/*.html, sitemap.xml, robots.txt, 404.html
TODO.md             ← curated checklist of missing items
TODO-generated.md   ← every "TODO" string still in content.json (rewritten on each build)
```

## Edit and build

1. Open `content.json` and replace any value starting with `TODO`. Anything left as `TODO` renders as a visible orange badge, so nothing is silently missing.
2. Set `site.url` to your final domain (needed for canonical URLs, Open Graph cards and the sitemap).
3. Run `node build.mjs`. Open `dist/index.html` in a browser to check.

To add a screenshot to a case study: put the image in `static/img/` (WebP or PNG, max ~1600px wide), then replace the `screenshot` TODO with the path. (The template currently shows the TODO badge; swap `badge(p.screenshot)` in `build.mjs` for `<img src="../${p.screenshot}" alt="…" width="1600" height="900" loading="lazy">` once you have images.)

To add your resume: put `resume.pdf` in `static/` and set `site.links.resume` to `resume.pdf`.

## Deploy: Vercel (recommended)

1. Create a GitHub repo (e.g. `portfolio`) and push this folder.
2. On vercel.com → Add New → Project → import the repo.
3. Framework preset: **Other**. Build command: `node build.mjs`. Output directory: `dist`.
4. Deploy. Your URL will be `https://<project>.vercel.app`; put it in `site.url`, commit, and Vercel rebuilds automatically.
5. Optional custom domain: Project → Settings → Domains.

## Deploy: GitHub Pages

1. Push this folder to a repo.
2. Add `.github/workflows/pages.yml`:

```yaml
name: Deploy
on: { push: { branches: [main] } }
permissions: { contents: read, pages: write, id-token: write }
jobs:
  deploy:
    runs-on: ubuntu-latest
    environment: { name: github-pages }
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with: { node-version: 20 }
      - run: node build.mjs
      - uses: actions/upload-pages-artifact@v3
        with: { path: dist }
      - uses: actions/deploy-pages@v4
```

3. Repo → Settings → Pages → Source: **GitHub Actions**.
4. If you use a repo named `manasvimittal27.github.io`, the site lives at the root. Otherwise it lives at `/<repo>/`; all links are relative so pages work, but the 404 page assumes root.

## After deploying

- Run Lighthouse (Chrome DevTools → Lighthouse) on the home page and one case study. The site ships ~10 KB of CSS/JS, no framework, so 90+ is expected; the one external request is Google Fonts. For a perfect score, self-host the Schibsted Grotesk font files in `static/` and drop the Google Fonts `<link>`.
- Check the Open Graph card at https://www.opengraph.xyz or by pasting the URL into a LinkedIn post draft.
- Submit `https://<your-domain>/sitemap.xml` in Google Search Console.

## Design notes

- One accent (emerald), white/black ground, pink only as a highlight field for TL;DRs. Dark mode follows the system and has a manual toggle (remembered in localStorage).
- Every card leads with a number, then the sentence.
- Accessibility: skip link, visible focus rings, 44px tap targets, semantic headings and lists, `aria-pressed` on filters with a live count, AA colour contrast in both themes, no animation.
- Requires a browser that supports CSS `light-dark()` (Chrome 123+, Safari 17.5+, Firefox 120+).
