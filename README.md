# rumahkardus-web

## Improved V3 changes
- Genre values are split on hyphens, en/em dashes, commas, semicolons, pipes, and slashes. Example: `arcade-sport` becomes two genres: `arcade` and `sport`.
- The same split genres appear as separate chips on each game card and separate options in the genre filter.
- Game cards now zoom in when entering the viewport and zoom out/fade when leaving it. The effect repeats when scrolling back and forth.
- PWA cache version bumped to v3.

## Deploy
Replace the previous site files with the complete contents of this folder, keeping `config.js` alongside `index.html`, then publish through the same GitHub Pages configuration.

PWA installation requires HTTPS. After deployment, refresh the site; if the old version persists, clear the site's browser storage/cache or uninstall and reinstall the PWA.
