# Sylesh Studio

Website for Shailesh (Sylesh) Joshi: paintings and prints, murals, homes and interiors, custom furniture, biography, timeline and news. Public address: https://syleshstudio.com

## What is here

- `index.html` is the whole site: one page, with its styles and script inline. Sections are switched by the link hash, for example `#homes` or `#h-la`. It carries a `noindex` tag so the GitHub Pages copy stays out of search results.
- `img/` holds every artwork and project photograph as WebP, a full-size file and a `-t` thumbnail where the original is large enough.
- `logo/` holds the SJ logo as SVG. The round seal is the main logo (`seal-badge.svg` carries its own dark disc); there are also the monogram alone, and horizontal and stacked lockups. Files ending in `-light` are for light backgrounds; the others are for dark backgrounds. `favicon.svg` is the browser-tab icon.
- `social.jpg` is the preview picture shown when the link is shared.
- `web/` holds files that only the public site needs: redirects from the previous site's addresses, headers and the not-found page.
- `worker/index.js` sends the contact form by email.

## Building and publishing

`node tools/build.mjs` writes the public site to `dist/`: it swaps in the real address and search tags, adds the sitemap, and stops if a picture is missing. Cloudflare runs it on each push to the `launch` branch, then `npx wrangler deploy` with the settings in `wrangler.jsonc`.

`main` is the staging copy at https://aeroassistindustries.github.io/sylesh-studio/. Review a change there first, then merge it into `launch` to publish it.

The contact form needs one secret on the Cloudflare Worker, `CONTACT_TO`, the inbox that receives messages. The address is kept out of this repository on purpose.

## Editing pictures

Camera date stamps were retouched out of 23 interior photographs in `img/`; the earlier versions are in the git history. Works show their series and number; to add a title, size or year, fill in the last field of the work's entry in `COLLS` in `index.html`.
