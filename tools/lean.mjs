// The home page is DispoVision's own, in the frame of a store page (build.mjs). That frame brings the store's scripts along: sliders, the drawer, the search, 1 MB.
// Nothing on the home page uses them, and home.js had to wait for them: on a slow line the pictures were not even asked for until 11 seconds in (Owen, 1-1).
// So the home page loads no script from another address, no font it does not show, and of the store's styles only the theme's own two files. The other pages keep
// everything: they use the store's own parts.
export const lean = html => html
  .replace(/<script\b[^>]*\bsrc="https?:\/\/[^"]*"[^>]*>\s*<\/script>/g, '')
  .replace(/<script>DVsite\.(before|after)\(\)<\/script>/g, '')   // (they stand around the store's theme.js)
  .replace(/<link\b[^>]*\brel="preload"[^>]*\bhref="https?:\/\/[^>]*>/g, '')
  .replace(/<link\b[^>]*>/g, all => /\brel="stylesheet"/.test(all) && /\bhref="https?:\/\//.test(all) && !/\/assets\/(theme|custom)\.css/.test(all) ? '' : all);
