# The devices on the home page, with light on them (Owen, January 1: "it looks like there is no lighting on the phone, there is no shine")

Every iPhone and the Cloud's iPad stand in one studio (`phones.py`, lamps in `shine.py`): a soft window crosses the glass, and the metal is lit from the side.

1. `blender -b phone_ready.blend --python tools/phones.py -- <full path of tools> jobs.json` saves each device as two layers (the body with its display see-through, and the display with a page on it), and the display's four corners in `quads.json`.
2. `phones_save.py <that folder> assets/home still|turn|rise [first last]` makes the webp pictures and, for the two series, the boxes for `data-box` in `src/home.html`. `over()` is the body with a see-through display, `put()` the same with the page on it.

| picture | pose (yaw, up, lean, roll, distance) | page on it |
|---|---|---|
| `phone-burgundy.webp` (`front`, over) | 0, 0, 0, 0, 2.1 | the app section's pages lie under it |
| `phone-turned.webp` (`cloud`, over), `cloud-phone.webp` (put) | -27, 12, 4.7, -8, 11 | Cloud |
| `turn1-*` (`turn00` to `turn39`, over) | from the first to the second in even steps | the page lies under it |
| `phone9-*` (`rise00` to `rise99`, put) | `"rise"`: lying to standing | `app/camera.webp` |
| `cloud-ipad.webp` (`pad`, put) | 27, 12, 4.7, 0, 7 | `editor/cloud-pad.webp` |
| `live-left.webp` silver, `live-right.webp` glacier (put) | 28 and -28, distance 5 | `app/album-join.webp`, `app/album.webp` |
| `lock-phone.webp` (`lock`, put), `lock-glass.webp` (over) | 27, 12, 4.7, 8, 11 | the camera with a film lock on (`load_film.py`) |

- **When a page of the app changes, every picture with that page baked in is made again** (all marked "put"), and its `?v=` goes up.
- front, cloud, turn, and rise carry `"shines"` with the first two poses: the window of light moves over the glass as the iPhone turns, and it is the same at both ends of each series.
- `turn1`: `data-quads` has the corners of the display in each picture, and home.js lays the app's page on them (`lay`).
- The SOFTWARE picture at the top is its own scene, all three devices in one render: `software_pick.py`.
- The film lock: the app's own drawing of a roll going in (`Resources/LoadFilm.tiff` in the app, 102 drawings), 30 a second, twice as fast as in the app. `load_film.py` says how the camera page is made.
