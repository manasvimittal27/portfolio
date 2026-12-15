// Zero-dependency static site generator. Usage: node build.mjs
// Reads content.json, writes the finished site to ./dist
import { readFileSync, writeFileSync, mkdirSync, cpSync, existsSync, rmSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = dirname(fileURLToPath(import.meta.url));
const C = JSON.parse(readFileSync(join(root, 'content.json'), 'utf8'));
const out = join(root, 'dist');
if (existsSync(out)) rmSync(out, { recursive: true });
mkdirSync(join(out, 'work'), { recursive: true });
cpSync(join(root, 'static'), out, { recursive: true });

const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const todo = s => typeof s === 'string' && s.startsWith('TODO');
const has = s => typeof s === 'string' && s.trim() !== '' && !todo(s);
const siteUrl = has(C.site.url) ? C.site.url.replace(/\/$/, '') : '';
const ext = u => /^https?:/.test(u);
const href = (u, base) => (ext(u) || u.startsWith('#') ? u : base + u);
const badge = s => `<span class="todo">${esc(s)}</span>`;

// A link, or a visible TODO badge when the URL is missing
function a(url, label, base = '', cls = '') {
  if (!url || todo(url)) return '';
  const x = ext(url) ? ' target="_blank" rel="noopener"' : '';
  return `<a class="${cls}" href="${esc(href(url, base))}"${x}>${esc(label)}</a>`;
}
const text = s => (todo(s) ? badge(s) : esc(s));

const L = C.site.links;
if (process.env.PREVIEW) L.resume = ''; // the claude.ai preview can't host PDFs
const emailHref = has(L.email) ? 'mailto:' + L.email : '';

function nav(base) {
  return `<header class="top"><div class="wrap bar">
  <a class="brand" href="${base}index.html">${esc(C.site.name)}</a>
  <nav aria-label="Main"><a href="${base}index.html#work">Work</a><a href="${base}index.html#experience">Experience</a><a href="${base}index.html#more">More</a><a href="${base}index.html#skills">Skills</a><a href="${base}index.html#contact">Contact</a></nav>
  <button class="theme" type="button" aria-label="Switch colour theme"><span aria-hidden="true">◐</span></button>
</div></header>`;
}

function page({ title, desc, path, base, body, jsonld = '' }) {
  const canon = siteUrl ? `${siteUrl}/${path}` : '';
  const og = siteUrl ? `${siteUrl}/og.png` : `${base}og.png`;
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>${esc(title)}</title>
<meta name="claude:search" content="A personal portfolio website for an analyst and AI builder, with featured project case studies, an experience timeline, a filterable grid of analytics projects, skills and contact details. Clean editorial layout in white, black and emerald with large numbers on each card. Also called a resume site or personal website.">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="description" content="${esc(desc)}">
${canon ? `<link rel="canonical" href="${esc(canon)}">` : ''}
<meta property="og:type" content="website">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:image" content="${esc(og)}">
${canon ? `<meta property="og:url" content="${esc(canon)}">` : ''}
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${esc(title)}">
<meta name="twitter:description" content="${esc(desc)}">
<meta name="twitter:image" content="${esc(og)}">
<meta name="theme-color" content="#ffffff" media="(prefers-color-scheme: light)">
<meta name="theme-color" content="#04140d" media="(prefers-color-scheme: dark)">
<link rel="icon" href="${base}favicon.svg" type="image/svg+xml">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Schibsted+Grotesk:wght@400;500;700;800&display=swap">
<link rel="stylesheet" href="${base}site.css">
<script>try{var t=localStorage.getItem('theme');if(t)document.documentElement.dataset.theme=t}catch(e){}</script>
${jsonld}
</head>
<body>
<a class="skip" href="#main">Skip to content</a>
${nav(base)}
<main id="main">
${body}
</main>
<footer class="foot"><div class="wrap">
<p>${esc(C.site.name)} · ${a(L.github, 'GitHub', base)} · ${a(L.linkedin, 'LinkedIn', base)} · ${a(emailHref, 'Email', base)}</p>
<p class="small">Every number on this site comes from a linked repo, demo or report. Simulated, fictional and synthetic data are labelled where used.</p>
</div></footer>
<script src="${base}site.js" defer></script>
</body>
</html>`;
}

const tags = t => `<ul class="tags">${t.map(x => `<li>${text(x)}</li>`).join('')}</ul>`;
const firstOf = (links, kind) => links.find(l => l.kind === kind);

function card(p, base) {
  const btn = (kind, label) => {
    const l = firstOf(p.links, kind);
    return l ? a(l.url, label, base, 'btn small') : '';
  };
  return `<article class="card">
  <p class="num">${esc(p.metric)}</p>
  <p class="note">${esc(p.metricNote)}</p>
  <h3><a href="${base}work/${p.slug}.html">${esc(p.title)}</a></h3>
  <p>${esc(p.outcome)}</p>
  ${tags(p.tags)}
  <div class="row">${btn('demo', 'Live demo')}${btn('video', 'Video')}${btn('code', 'Code')}</div>
  <a class="more" href="${base}work/${p.slug}.html">Read the case study <span aria-hidden="true">→</span></a>
</article>`;
}

// ---------- Home ----------
const filters = ['Python', 'SQL', 'Tableau', 'Stats', 'LLM/Agents'];
const home = `
<section class="hero"><div class="wrap hgrid">
  <div>
    <p class="eyebrow">${esc(C.site.name)} · Data analyst and AI builder</p>
    <h1>${esc(C.site.positioning)}</h1>
    <p class="lede">${esc(C.site.subline)}</p>
    <div class="row">
      ${a(L.resume, 'Resume', '', 'btn primary')}
      ${a(L.linkedin, 'LinkedIn', '', 'btn')}
      ${a(L.github, 'GitHub', '', 'btn')}
      ${a(emailHref, 'Email', '', 'btn')}
    </div>
  </div>
  <ul class="proof" aria-label="Highlights">
    ${C.stats.map(s => `<li><a href="${esc(s.href)}"><span class="pn">${esc(s.num)}</span><span>${esc(s.label)}</span></a></li>`).join('')}
  </ul>
</div></section>

<section id="work" class="band"><div class="wrap">
  <h2>Featured work</h2>
  <p class="sub">Five projects, each with a full case study: problem, decisions, evaluation, and what failed.</p>
  <div class="cards">${C.featured.map(p => card(p, '')).join('')}</div>
</div></section>

<section id="experience" class="band alt"><div class="wrap">
  <h2>Experience</h2>
  <ol class="timeline">
  ${C.experience.map(e => `<li>
    <div class="when"><strong>${esc(e.org)}</strong><span>${text(e.role)}</span><span>${text(e.period)}</span></div>
    <ul class="bul">${e.bullets.map(b => `<li>${esc(b)}</li>`).join('')}</ul>
  </li>`).join('')}
  </ol>
</div></section>

<section id="more" class="band"><div class="wrap">
  <h2>More analytics and AI work</h2>
  <div class="filters" role="group" aria-label="Filter projects">
    <button type="button" aria-pressed="true" data-f="all">All</button>
    ${filters.map(f => `<button type="button" aria-pressed="false" data-f="${esc(f)}">${esc(f)}</button>`).join('')}
  </div>
  <p class="sr" aria-live="polite" id="fcount"></p>
  <div class="cards three" id="grid">
  ${C.more.map(m => `<article class="card" data-f="${esc(m.filters.join('|'))}">
    <p class="num">${esc(m.metric)}</p>
    <p class="note">${esc(m.metricNote)}</p>
    <h3>${esc(m.title)}</h3>
    ${m.label ? `<p class="label">${esc(m.label)}</p>` : ''}
    <p>${m.summary.split('TODO').map((s, i) => (i ? badge('TODO' + s) : esc(s))).join('')}</p>
    ${tags(m.tags)}
    <div class="row">${m.links.map(l => a(l.url, l.label, '', 'link')).join('')}</div>
  </article>`).join('')}
  </div>
</div></section>

<section id="skills" class="band alt"><div class="wrap">
  <h2>What I can do</h2>
  <div class="skills">
  ${C.skills.map(s => `<article>
    <h3>${esc(s.can)}</h3>
    ${tags(s.tools)}
    <p>${esc(s.proof)}</p>
    <p class="ev">Proof: ${s.evidence.map(e => a(e.url, e.label, '')).join(' · ')}</p>
  </article>`).join('')}
  </div>
</div></section>

<section id="about" class="band"><div class="wrap narrow">
  <h2>About</h2>
  <p class="big">${C.about.map(esc).join(' ')}</p>
  ${C.credentials ? `<div class="creds">
    <div><h3>Education</h3><p>${esc(C.credentials.education)}</p>
    <h3>Certifications</h3><ul class="bul">${C.credentials.certifications.map(c => `<li>${esc(c)}</li>`).join('')}</ul></div>
    <div><h3>Leadership</h3><ul class="bul">${C.credentials.leadership.map(c => `<li>${esc(c)}</li>`).join('')}</ul></div>
  </div>` : ''}
</div></section>

<section id="contact" class="band accent"><div class="wrap narrow">
  <h2>Contact</h2>
  <p class="big">${esc(C.hire)}</p>
  <div class="row">
    ${a(emailHref, todo(L.email) ? 'Email' : L.email, '', 'btn primary')}
    ${a(L.linkedin, 'LinkedIn', '', 'btn')}
    ${a(L.github, 'GitHub', '', 'btn')}
    ${a(L.resume, 'Resume', '', 'btn')}
  </div>
</div></section>`;

const personLd = `<script type="application/ld+json">${JSON.stringify({
  '@context': 'https://schema.org', '@type': 'Person', name: C.site.name,
  jobTitle: 'Data analyst and AI builder',
  sameAs: [L.github, L.linkedin].filter(x => !todo(x)),
  ...(siteUrl ? { url: siteUrl } : {})
}).replace(/</g, '\\u003c')}</script>`;

writeFileSync(join(out, 'index.html'), page({ title: C.site.title, desc: C.site.description, path: '', base: '', body: home, jsonld: personLd }));

// ---------- Case studies ----------
const kindOrder = ['demo', 'video', 'code', 'writeup', 'other'];
C.featured.forEach((p, i) => {
  const base = '../';
  const next = C.featured[(i + 1) % C.featured.length];
  const secs = [['tldr', 'TL;DR'], ['problem', 'Problem'], ['role', 'Role and team'], ['approach', 'Approach'], ['decisions', 'Key decisions'], ['results', 'Results'], ['failed', 'What failed, what’s next'], ['stack', 'Stack'], ['links', 'Links']].filter(([id]) => id !== 'failed' || has(p.failed));
  const body = `
<article class="case">
<header class="chead"><div class="wrap">
  <p class="eyebrow"><a href="../index.html#work">← All work</a> · ${esc(p.kicker)}</p>
  <h1>${esc(p.title)}</h1>
  <div class="hl"><span class="num">${esc(p.metric)}</span><span>${esc(p.metricNote)}</span></div>
  <div class="row">${p.links.filter(l => ['demo', 'video', 'code'].includes(l.kind)).map(l => a(l.url, l.label, base, 'btn small')).join('')}</div>
</div></header>
<nav class="toc wrap scroll" aria-label="On this page">${secs.map(([id, t]) => `<a href="#${id}">${t}</a>`).join('')}</nav>
<div class="wrap narrow body">
  <section id="tldr" class="tldr"><h2>TL;DR</h2><p>${esc(p.tldr)}</p></section>
  <section id="problem"><h2>Problem and who it hurts</h2><p>${esc(p.problem)}</p></section>
  <section id="role"><h2>My role and team</h2><p>${esc(p.role)}</p></section>
  <section id="approach"><h2>Approach and architecture</h2>
    <ol class="flow" aria-label="Pipeline, in order">${p.steps.map(s => `<li><strong>${esc(s.t)}</strong><span>${esc(s.d)}</span></li>`).join('')}</ol>
    ${has(p.screenshot) ? `<figure class="shot"><img src="../${esc(p.screenshot)}" alt="${esc(p.title)} screenshot" loading="lazy" style="max-width:100%;height:auto"></figure>` : ''}
  </section>
  <section id="decisions"><h2>Key decisions and why</h2><ul class="bul">${p.decisions.map(d => `<li>${text(d)}</li>`).join('')}</ul></section>
  <section id="results"><h2>Evaluation and results</h2>
    <table class="kv stack"><thead><tr><th scope="col">Measure</th><th scope="col">Result</th></tr></thead><tbody>
    ${p.results.map(r => `<tr><td>${esc(r.k)}</td><td>${r.v.includes('TODO') ? r.v.split('TODO').map((s, j) => (j ? badge('TODO' + s) : esc(s))).join('') : esc(r.v)}</td></tr>`).join('')}
    </tbody></table>
  </section>
  ${has(p.failed) ? `<section id="failed"><h2>What failed and what I’d do next</h2><p>${esc(p.failed)}</p></section>` : ''}
  <section id="stack"><h2>Stack</h2>${tags(p.stack)}</section>
  <section id="links"><h2>Links</h2><ul class="links">${[...p.links].sort((x, y) => kindOrder.indexOf(x.kind) - kindOrder.indexOf(y.kind)).map(l => `<li>${a(l.url, l.label, base)}</li>`).join('')}</ul></section>
  <p class="nextp">Next case study: <a href="${next.slug}.html">${esc(next.title)} →</a></p>
</div>
</article>`;
  writeFileSync(join(out, 'work', `${p.slug}.html`), page({ title: `${p.title} · ${C.site.name}`, desc: p.tldr, path: `work/${p.slug}.html`, base, body }));
});

// ---------- 404, sitemap, robots ----------
writeFileSync(join(out, '404.html'), page({ title: `Not found · ${C.site.name}`, desc: C.site.description, path: '404.html', base: '/', body: `<section class="band"><div class="wrap narrow"><h1>Page not found</h1><p><a href="/">Back to the portfolio</a></p></div></section>` }));
const today = new Date().toISOString().slice(0, 10);
if (siteUrl) {
  writeFileSync(join(out, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${['', ...C.featured.map(p => `work/${p.slug}.html`)].map(p => `  <url><loc>${siteUrl}/${p}</loc><lastmod>${today}</lastmod></url>`).join('\n')}
</urlset>
`);
  writeFileSync(join(out, 'robots.txt'), `User-agent: *\nAllow: /\nSitemap: ${siteUrl}/sitemap.xml\n`);
} else {
  writeFileSync(join(out, 'robots.txt'), `User-agent: *\nAllow: /\n`);
  console.warn('Note: set site.url in content.json after deploying to get sitemap.xml, canonical URLs and absolute Open Graph image URLs.');
}

// ---------- TODO report ----------
const todos = [];
(function walk(o, path) {
  if (typeof o === 'string') { if (o.includes('TODO') && !path.startsWith('_readme')) todos.push(`${path}: ${o}`); return; }
  if (o && typeof o === 'object') for (const k of Object.keys(o)) walk(o[k], path ? `${path}.${k}` : k);
})(C, '');

console.log(`Built ${2 + C.featured.length} pages into dist/. ${todos.length} TODOs left (see TODO-generated.md).`);
