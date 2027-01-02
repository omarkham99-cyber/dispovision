# The devices on the home page, with light on them (Owen, January 1: "it looks like there is no lighting on the phone, there is no shine")

Every iPhone and the Cloud's iPad stand in one studio (`phones.py`): THE LIGHT IS ON THE METAL, bright along one side and the corners, and THE DISPLAYS SHOW THE APP AND NOTHING ELSE.
For two hours that day a window of light lay across every display, with a diagonal edge. Owen: "No glare on screens", "it looks very fake right now", and "maybe the glare could look good".
A wide, soft one was tried next to none: it only turned the app's black into gray. `phones.py` can still make one (`"shine"` in `STUDIO`, and `shine.py` for the SOFTWARE picture); show it to Owen before it goes on the page.

1. `blender -b phone_ready.blend --python tools/phones.py -- <full path of tools> jobs.json` saves each device as two layers (the body with its display see-through, and the display with a page on it), and the display's four corners in `quads.json`.
2. `phones_save.py <that folder> assets/home still|turn|lturn|rise [first last]` makes the webp pictures and, for the two series, the boxes for `data-box` in `src/home.html`. `over()` is the body with a see-through display, `put()` the same with the page on it.

| picture | pose (yaw, up, lean, roll, distance) | page on it |
|---|---|---|
| `phone-burgundy.webp` (`front`, over) | 0, 0, 0, 0, 2.1 | the app section's pages lie under it |
| `phone-turned.webp` (`cloud`, over), `cloud-phone.webp` (put) | -27, 12, 4.7, -8, 11 | Cloud |
| `turn2-*` (`turn00` to `turn39`, over) | from the first to the second in even steps | the page lies under it |
| `turn3-*` (`lturn00` to `lturn39`, over) | from the front to the film lock's 27, 12, 4.7, 8, 11 in even steps | the page lies under it, and goes black for the film |
| `phone10-*` (`rise00` to `rise99`, put) | `"rise"`: lying to standing | `app/camera.webp` |
| `cloud-ipad.webp` (`pad`, put) | 27, 12, 4.7, 0, 7 | `editor/cloud-pad.webp` |
| `live-left.webp` silver, `live-right.webp` glacier (put) | 28 and -28, distance 5 | `app/album-join.webp`, `app/album.webp` |
| `lock-phone.webp` (`lock`, put), `lock-glass.webp` (over) | 27, 12, 4.7, 8, 11 | the camera with a film lock on (`load_film.py`) |

- **When a page of the app changes, every picture with that page baked in is made again** (all marked "put"), and its `?v=` goes up.
- `turn2`: `data-quads` has the corners of the display in each picture, and home.js lays the app's page on them (`lay`).
- The live album's three iPhones are one size (`SIDE` in home.js; the side ones were .88, and Owen: "should be more similar size").
- The SOFTWARE picture at the top is its own scene, all three devices in one render: `software_pick.py`.
- The film lock: the app's own drawing of a roll going in (`Resources/LoadFilm.tiff` in the app, 102 drawings), 15 a second, as in the app (it ran twice as fast, and Owen, January 2: "why does the film lock animation play so fast?"). `load_film.py` says how the camera page is made.
- ONE burgundy iPhone goes through four scenes (app, Cloud, live album, film lock); two are never on the screen at once (Owen, January 2). home.js: `toCloud`, `toAlbum`, `toLock`. Down the page one swipe plays one movement, and none can be skipped; up the page nothing plays (`Stack`).
