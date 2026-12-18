# dispovision.com

The DispoVision website. It is a copy of the DispoVision pages of the Color Precision store, on DispoVision's own address, and it sells through that store.

- `/` is the store's DispoVision page, `/lens/` is the store's DispoVision Lens page, `/cart/` is the store's cart page.
- `build.mjs` copies those pages from the live store (run `node build.mjs`), leaves out Shopify's tracking and wallet scripts, and points every other link at the store.
- `assets/site.js` shows prices in the visitor's currency and makes Pre-order put the lens (and caps) in a cart, then open `/cart/`.
- `assets/cart.js` and `src/cart.html` are the cart page. Check Out opens the store's checkout.

The site is rebuilt and put online on every change here and once a day, so a change to the store's pages shows up here.
