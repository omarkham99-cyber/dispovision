# The photos on the iPhone's screens (assets/home/app)

ONLY PHOTOS OWEN SHOT (Owen, December 30: "only put images that I have shot on it"). The editor's pictures may use the gallery ones ("on the desktop editor it doesn't matter").

All are from Italy, December 23 to 28, 2026, shot with DispoVision, and exported by the Mac editor with the edits they have in Owen's library; saved without location.
No photos of Owen or family at home.

- `roll.webp`, 27 down to 12: pink house, palazzo, boats, greenhouse; flowers, yellow house, river, painted shop door; jewelry boxes, view down to the sea, house behind a hedge, restaurant; painted room, street, park bench, corner building. Used in the app section.
  The dark ones were opened in the Mac editor for the site (Owen, December 31: "more balanced and filmy"), over the look each has in the library, which was not changed:
  boats, yellow house, river, street, corner building, and hedge: exposure 0.3, shadows 1, highlights -0.6 (river -1.9); view to the sea: 0.45, 1.6, -1, contrast -0.1;
  greenhouse: 0.08, 0.7, -0.4, contrast 0.12; restaurant: 0.08, 0.7, -0.6; palazzo: 0.05, 0.9, -0.4.
  Owen crossed these out on December 31, so do not bring them back: gelato, corner house, fountain, Christmas tree, castle, glass dome, neon at night, backlit street, bookshop, pine tree. What stays is bright and sharp, with color; dark and backlit ones go.
- Under the phone it says that all images were shot with the DispoVision app, so nothing from another camera goes on its screens (files named IMG in the library are from the regular camera).
- `camera.webp`: the river in the viewfinder, and the newest of the roll (the pink house) as the small picture. The flash is off: the page lays `flash.webp` over it. The frames of the phone standing up (`iphone-rise/`, burgundy) show the same screen: when it changes, they are rendered again (tools/devices.md).
- `album.webp`: greenhouse, painted shop door, palazzo; flowers, restaurant, river; boats, pink house, park bench. `album-join.webp`: the river, as dark as the app makes it.
- `roll.webp` is the app's own page with these photos on a real roll (January 1, app 1791699: outline logo, Select as a box, white + canister, the days as "Dec. 23-28 ('26)", five drawings at the bottom), nothing pasted in:
  a debug build signed for this Mac, in an iPhone 17 Pro simulator; each photo cut 2:3 around the point it is shown by, oldest first as `Documents/seed/01.jpg` to `27.jpg` (the last 16 are the ones above; only those are on the screen), then
  `-dvFakeShot=27 -dv_save_camera_roll NO -cp_onboarded YES -fakeFeed -skipCamPerm -fakeCameraBuilt -dv_white NO`. The photos' days are `created` in `Library/Application Support/Shots/index.json`, set with the app closed.
- The camera page comes from the same run; its viewfinder is white in a simulator, and the river is laid into it (rows 348 to 2156).
