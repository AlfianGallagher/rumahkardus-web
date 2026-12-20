# rumahkardus-web

## Improved V3 changes
- Genre values are split on hyphens, en/em dashes, commas, semicolons, pipes, and slashes. Example: `arcade-sport` becomes two genres: `arcade` and `sport`.
- The same split genres appear as separate chips on each game card and separate options in the genre filter.
- Game cards now zoom in when entering the viewport and zoom out/fade when leaving it. The effect repeats when scrolling back and forth.
- PWA cache version bumped to v3.

## Deploy
Replace the previous site files with the complete contents of this folder, keeping `config.js` alongside `index.html`, then publish through the same GitHub Pages configuration.

PWA installation requires HTTPS. After deployment, refresh the site; if the old version persists, clear the site's browser storage/cache or uninstall and reinstall the PWA.

## Independent project pages (2026-12-21)

- `/p3precomp/`, `/assassinscreed/`, `/fifastreet/` are real static HTML pages.
- The catalog's named project cards link to these pages. Other games retain the original details modal.
- Public project details, covers, screenshots, releases and project-specific devlogs load from the same Supabase database. No database migration or new credentials are required. Unpublished rows are excluded, even in an admin session. If more than one project matches a game family, the page offers a selection instead of guessing.
- All pages share the existing theme, three languages, and the same installed-PWA scope. The service-worker cache version is v7.
- Includes the original Google Search Console verification file and an updated sitemap with all four public routes.
- P3PRecomp includes a dated RK136 battle benchmark snapshot; it is a static historical result, not the current project status or a performance guarantee.

## Update GitHub Pages

Extract this ZIP and upload its contents directly into the existing website repository root (not the private recompilation repository). Keep the three project folders intact and keep the Google verification file alongside `index.html`. No game files are included. When GitHub Pages finishes, check the three URLs and resubmit `sitemap.xml` in Search Console. A sitemap helps discovery but is not a guarantee of indexing.
