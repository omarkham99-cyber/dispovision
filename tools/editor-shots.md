# The editor's pictures (assets/home/editor)

`mac-1..4.webp` and `pad-1..4.webp` are the DispoVision editor's own window, photographed by the editor (DispoVisionMac), never drawn by hand:
1 six photos, the fourth with the yellow look and white balance +3, exposure marked; 2 the same with exposure +2 and contrast +2, contrast marked (the software page's picture); 3 the same photo large, 4 in black and white.
`step-1..5.webp` are the part of the window that changes on the way from 1 to 2: exposure +1, +2, then contrast 0, +1, +2 (cut at 405,735 to 855,1290 of 2400 x 1500; `-s` at 1280 x 800). home.js plays them.
Owen, January 1: "The desktop editor should go from exp to contrast in the small screen. The first swipe should animate the image getting bigger in screen." The file dates set the order of the photos; photos 3, 5, and 6 have the yellow look, and 6 exposure +2, contrast +2, highlights -19, shadows +5.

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
- January 2: taken again with the "iPhone gallery" row (editor 8f66f8d). 9 of the 13 photos say that an iPhone sent them (`info.from` = "iPhone"). The Mac has no live or shared albums, so its list has neither; the iPad's has both.
  The iPad's page is what the app itself draws (`drawHierarchy`), so nothing of iPadOS lies over it (17.5 puts three dots at the top). It is rendered as `pad` in `devices.md`.
  On a hotspot, or with Low Data Mode on, the editor fetches no photos: the scratch copies call `Net.shared.still()` after signing in.
- iPhone: Gallery, then the cloud at the bottom, "Shared albums" folded. The simulator build must be signed for this Mac (`CODE_SIGN_IDENTITY=-`), or it has no keychain and the live album stays empty.

## The SOFTWARE pick (`assets/home/software.webp`)

Owen (December 31): "The software icon should also have the cloud and tables next to them ... What about rendering a MacBook Pro for it". Five were wrong. A leaning iPad with a
lamp in its frame and Owen's cloud above: "horrible", "Why is there a cloud", "Where is the iPhone". The iPad and iPhone straight from the front: "SO FLAT". All three turned one way, close up, with the
grid of small photos on each: "looks so bad too". iPad left, iPhone in the middle, MacBook Pro behind: "looks bad", its "angle and layout". All three turned as the lens is: "None of these".
Then Owen said the layout: "Mac centers looking straight, iPhone on left looking right, iPad on right looking left". ONE LARGE PHOTO on each screen, NO cloud. Next Owen drew the iPhone further right ("Move it to right"): it stood in front of the MacBook Pro's photo then: "Moved iPhone too much". Now it overlaps the MacBook Pro
about as much as the iPad does, and the photo is all there.
Then Owen drew the iPhone LEANING, its top to the left and its lower end in front of the keyboard ("iPhone should be oriented more like that"): `phone`'s last number, and `phoneat`, the middle of the phone in
the picture. "Also make it the dark purple of the iPhone 18 pro": Apple calls it Burgundy (`phonemetal`, set beside Apple's own picture of it; its antenna lines are nearly the same color, not white).
The light (Owen, of a flat gray one with white lines around the edges: "The lighting looks bad") is the lens's: one large soft light from the upper right, no lamp shapes. The rims are darker metal (`edge`), never white outlines.
The MacBook Pro is the dark gray one (`macmetal`; Owen, of the silver one with the screen shining on it: "make it the dark grey MacBook Pro so it's not a bright and reflective here").
The photo is in the MIDDLE of each screen (Owen: "Why on the iPad does it go to the right"): the photo list is closed (`desk.panel = false`). The MacBook Pro shows a wide photo, Owen's palazzo, which fills its window;
the iPad shows the portrait. Both screens are taken as the editor's pictures above are, on All photos, and are kept with the models as macw5.png (2400 x 1500) and pad5.png (1240 x 1653).
January 1, of that leaning iPhone: "why is the iPhone facing down now", "I didn't tell you to change how it's pointing, just rotation", "it needs to be a hooch more left". So the iPhone is placed as it stood before
(`phone`) and then only rotated in the picture (`phonespin`); never turned in the room and leaned after, which points its screen at the floor.
Later that day, replacing the 32 degree lean: "it should be the same angle but reversed as the iPad", then, of a picture with exactly that, "a little more counter clockwise rotation". `phone` is now the iPad's angle in the picture mirrored (worked
out from the camera: top edge 6.4 degrees, sides 2.7), and `phonespin` 8 is the little more; no `phoneat`. "Push the iPhone back a little bit": 4.5 cm (y -20 to -15.5); behind -14.5 it would touch the MacBook Pro.
"It looks way too big, like 4.5 iPhones can fit on an iPad screen": `phonesize` 109 had been 1.5 times too large beside the iPad (two fitted). The iPad's screen is 15.1 x 20.1 cm in this room, so 4.5 iPhones on it make `phonesize` 72. Its right edge stays off the MacBook Pro's photo.
Then, of 72: "Phone too small". It was 11.8 cm tall beside a MacBook Pro in its real size. Now `phonesize` 88, halfway between the two and close to a real iPhone (15 cm) beside the MacBook Pro; x -14.5 keeps its left edge where it was.

`tools/software_phone.py` saves the site's own iPhone with the app's camera on its screen; `tools/software_pick.py` renders all three (2600 wide, 200 samples, some seconds). Saved at 1600 wide.
The iPhone shows the same camera screen as the app section (`assets/home/app/camera.webp`). When that one is taken again, this one is too: `tools/software_screen.py` puts it on the saved iPhone, then render (January 1: it still had the old buttons).
It is ONE render: one room, one light, one camera, nothing pasted together (Owen: "it should be one so the light can be accurate across them all"). Crop to the devices' edges before it is made 1600 wide.
The displays show the app and nothing else (Owen, January 1: "No glare on screens"): no `glass` and no `shine` in the layout. A window of light lay on each of them for two hours and looked "very fake".

The models are free, CC Attribution, and not in this repository (they are in Documents/Color Precision/3D models/DispoVision site):
- "MacBook Pro M3 16 inch 2024" by jackbaeten, sketchfab.com/3d-models/macbook-pro-m3-16-inch-2024-8e34fc2b303144f78490007d91ff57c4
- "Apple Pencil & iPad Pro" by eltayerkebulan, sketchfab.com/3d-models/apple-pencil-ipad-pro-405089fc7b7d4509a6e1d35b185db384 (the Pencil is left out)

## January 1: phones, and the iPhones' colors

- The editor section shows the Mac window on phones too (`mac-1..4.webp`). `pad-1..4.webp` stood there: "Why is this the iPad". They are not on the page now.
  Phones get `mac-1..4-s.webp` (1280 x 800, quality 84, shrunk from the large ones): new window pictures need new small ones too, and a higher `?v=` on both.
- The three iPhones of the live album are three colors of the iPhone 18 Pro ("The phones should be the 3 different iPhone 18 pro colors"): silver, burgundy (the one that comes from the sections before), glacier.
  Black, the fourth, is lost on the dark page. The side ones are turned in "like those 3 sided bathroom mirrors" (January 1). How every device is rendered: `tools/devices.md`.
- The Cloud section's window has a small copy for phones too (the iPad's page is now on a rendered iPad, `cloud-ipad.webp`; `cloud-pad.webp` is what goes on it): `cloud-mac-s.webp` (1200 px wide) and `cloud-pad-s.webp` (620 px wide), quality 82. New pictures need new small ones, and a higher `?v=` on both.
