# The editor's pictures (assets/home/editor)

`mac-1..4.webp` and `pad-1..4.webp` are the DispoVision editor's own window, photographed by the editor (DispoVisionMac), never drawn by hand:
1 six photos, 2 the fourth with the yellow look, exposure +2, white balance +3, contrast +2, 3 the same photo large, 4 in black and white.

- Photos: the gallery ones the iPhone's screens use (dv-viewer/tools/app-screens/seed27), in this order: 27 26 25 24 23 20 22 18 17 14 13 09 16 12 21 19 15 11,
  with three of Owen's own from Italy, picked by Owen, in place of the third, fifth, and sixth: boats, palazzo, river (December 24 and 28, with the edits they have in Owen's library; saved without location).
  The portrait, the fourth, stays: Owen likes its colors. The iPhone's pictures are not these: they show Owen's own photos only (phone-photos.md).
- Mac: in a scratch copy of DispoVisionMac, a check that adds the photos to a 1440 x 900 window, sets the edit through `Desk`, and saves
  `window.contentView.superview` with `cacheDisplay` (the superview has the window's buttons). Saved at 2400 x 1500.
- iPad: the debug build in an iPad Pro 13-inch simulator, `-dv_look none -dvFresh -dvAdd <photos>`, the same edit, `simctl io screenshot`. Saved at 1240 wide.
Take them again when the editor's look changes, and raise the ?v= numbers in src/home.html.

## The Cloud section (`cloud-mac.webp`, `cloud-pad.webp`, and the iPhone's `app/cloud.webp`)

Owen (December 31): "the cloud page doesn't even have the cloud icons, or the cloud folder on the iPhone page". All three are signed in to one made-up account on
DispoVision Cloud's own server, run on this Mac alone, with 13 of Owen's own photos (phone-photos.md) in Road trip, Italy, and December: every photo and album has its cloud.

- Mac: a check in a scratch copy signs in, waits for the photos, and calls `Sync.shared?.fetchAll()` (a cloud with an arrow is a photo that is not on this device yet).
- iPad: the same, in an iPad Pro 13-inch simulator, with the iPhone's albums handed over by `-dvHands=FILE`.
- iPhone: Gallery, then the cloud at the bottom, "Shared albums" folded. The simulator build must be signed for this Mac (`CODE_SIGN_IDENTITY=-`), or it has no keychain and the live album stays empty.

## The SOFTWARE pick (`assets/home/software.webp`)

Owen (December 31): "The software icon should also have the cloud and tables next to them ... What about rendering a MacBook Pro for it". The first one, with a leaning iPad and Owen's cloud
above, was "horrible": "Why is there a cloud", "Where is the iPhone". So: a MacBook Pro, an iPad, an iPhone, NO cloud, and the iPad straight from the front with even black glass (no lamp in it).
`tools/software_pick.py` renders the Cloud section's own two windows on the MacBook Pro (2400 wide, 64 samples, `mac`) and the iPad Pro (1500 wide, 32 samples, `pad`) in Blender;
`tools/software_join.py mac.png pad.png assets/home out.png C 1700` stands them together with the site's own iPhone (phone.webp, app/camera.webp). Saved at 1600 wide.

The models are free, CC Attribution, and not in this repository (they are in Documents/Color Precision/3D models/DispoVision site):
- "MacBook Pro M3 16 inch 2024" by jackbaeten, sketchfab.com/3d-models/macbook-pro-m3-16-inch-2024-8e34fc2b303144f78490007d91ff57c4
- "Apple Pencil & iPad Pro" by eltayerkebulan, sketchfab.com/3d-models/apple-pencil-ipad-pro-405089fc7b7d4509a6e1d35b185db384 (the Pencil is left out)
