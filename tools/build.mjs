/* Builds the public site into dist/ from the staging page.
   Staging (index.html at the root) keeps its noindex tag; the public copy gets the real address, search tags and sitemap.
   Run: node tools/build.mjs */
import { readFileSync, writeFileSync, rmSync, mkdirSync, cpSync, existsSync, readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..'), OUT = join(ROOT, 'dist'), SITE = 'https://syleshstudio.com';
const die = m => { console.error('build stopped: ' + m); process.exit(1); };
let html = readFileSync(join(ROOT, 'index.html'), 'utf8');
const swap = (from, to) => { if (html.split(from).length !== 2) die(`expected exactly one "${from.slice(0, 70)}"`); html = html.replace(from, () => to); };

swap('<meta name="robots" content="noindex">', `<meta name="robots" content="index,follow,max-image-preview:large">\n<link rel="canonical" href="${SITE}/">`);
swap('<meta property="og:image" content="https://aeroassistindustries.github.io/sylesh-studio/social.jpg">',
  `<meta property="og:url" content="${SITE}/">\n<meta property="og:site_name" content="Sylesh Studio">\n<meta property="og:image" content="${SITE}/social.jpg">\n<meta property="og:image:width" content="1200">\n<meta property="og:image:height" content="630">`);

for (const w of ['noindex', 'github.io', 'staging', 'open items', 'to be added']) if (html.toLowerCase().includes(w)) die(`"${w}" is still in the public page`);

/* every picture the page can ask for has to exist */
const colls = JSON.parse(html.match(/^const COLLS = (\[.*\]);$/m)?.[1] ?? die('collection data not found'));
const files = new Set([...html.matchAll(/img\/([\w-]+)\.webp/g)].map(m => m[1]));
for (const c of colls) { files.add(c.cover); for (const it of c.items) { files.add(it[0]); files.add(it[3]); } }
const missing = [...files].filter(f => !existsSync(join(ROOT, 'img', f + '.webp')));
if (missing.length) die('missing pictures: ' + missing.join(', '));

rmSync(OUT, { recursive: true, force: true }); mkdirSync(OUT);
writeFileSync(join(OUT, 'index.html'), html);
for (const d of ['img', 'logo']) cpSync(join(ROOT, d), join(OUT, d), { recursive: true });
for (const f of ['social.jpg', 'favicon.ico', 'apple-touch-icon.png']) cpSync(join(ROOT, f), join(OUT, f));
for (const f of readdirSync(join(ROOT, 'web'))) cpSync(join(ROOT, 'web', f), join(OUT, f));

/* the works open from links inside one page, so the sitemap lists the pictures for image search */
const pics = [...new Set(colls.flatMap(c => c.items.map(it => it[0])))];
const day = new Date().toISOString().slice(0, 10);
writeFileSync(join(OUT, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">\n<url><loc>${SITE}/</loc><lastmod>${day}</lastmod>\n${pics.map(p => `<image:image><image:loc>${SITE}/img/${p}.webp</image:loc></image:image>`).join('\n')}\n</url>\n</urlset>\n`);
writeFileSync(join(OUT, 'robots.txt'), `User-agent: *\nAllow: /\n\nSitemap: ${SITE}/sitemap.xml\n`);
console.log(`built dist/: ${files.size} pictures checked, ${pics.length} in the sitemap`);
