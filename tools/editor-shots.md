# The editor's pictures (assets/home/editor)

`mac-1..4.webp` and `pad-1..4.webp` are the DispoVision editor's own window, photographed by the editor (DispoVisionMac), never drawn by hand:
1 six photos, 2 the fourth with the yellow look, exposure +2, white balance +3, contrast +2, 3 the same photo large, 4 in black and white.

- Photos: the gallery ones the iPhone's screens use (dv-viewer/tools/app-screens/seed27), in this order: 27 26 25 24 23 20 22 18 17 14 13 09 16 12 21 19 15 11,
  with three of Owen's own from Italy, picked by Owen, in place of the third, fifth, and sixth: boats, palazzo, river (December 24 and 28, with the edits they have in Owen's library; saved without location).
  The portrait, the fourth, stays: Owen likes its colors. The phone in the Cloud section (`app/roll-cloud.webp`) is `app/roll.webp` with the same three swapped in.
- Mac: in a scratch copy of DispoVisionMac, a check that adds the photos to a 1440 x 900 window, sets the edit through `Desk`, and saves
  `window.contentView.superview` with `cacheDisplay` (the superview has the window's buttons). Saved at 2400 x 1500.
- iPad: the debug build in an iPad Pro 13-inch simulator, `-dv_look none -dvFresh -dvAdd <photos>`, the same edit, `simctl io screenshot`. Saved at 1240 wide.
Take them again when the editor's look changes, and raise the ?v= numbers in src/home.html.
