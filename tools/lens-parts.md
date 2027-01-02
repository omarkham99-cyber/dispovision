# The lens in pieces ("REAL DISPOSABLE LENS INSIDE.")

It was a film of 96 pictures (11 MB on a sharp screen). Owen, January 2: "really jumpy. Is this the connection or did you do something". Both: on a slow line most pictures were missing, and even with all of them there Safari dropped about one in ten.
Now home.js draws it anew at every refresh, from 55 pictures (2.2 MB sharp, 1.2 MB on phones), and starts with the first 21 (half of that).

- **How**: `Solid` in home.js is a small piece of WebGL. It knows the rough shape of a thing and how it lay in each picture, lays the two nearest pictures on that shape from where their camera stood, turns the shape to the moment asked for, and fades one into the other.
  `Apart` is the lens on top of it (housing, insert, glass: round shapes in cm, `SHAPES`); `Phone` is the iPhone of the software part (`devices.md`).
- **Moments** run from 0 (whole) to 95 (in pieces). `lens-parts/poses.json` has the poses of the old film, `lens-parts/where.json` how the camera stands at each (`lens_parts.sh` with `WHERE=1`). The movement on the page is the same as before.
- **Which moments have a picture**: the housing 8, the insert 13 (its light changes as it leaves the housing), the glass 34: what shines in it and what is seen through it change fast, and with 13 its dark middle showed twice. Glass pictures are tiny (200 KB for all).
  Without moment 39 of the housing, the wall behind the hole had a light band half way.

To make them again: `lens_parts.sh <dir>/full 64 279 housing,insert,inner,glass <the insert's moments>`, the same with `inner,glass` and the glass's moments (about 8 minutes in all), `lens_parts.py <dir>/full`, `pack_pictures.py`, and the new bundles to the store's Files.
`parts4.webp`, which shows until the lens can be drawn, is layer `all` at moment 95, 1640 px, quality 70.

- **Unpacking waits** (`unpack` in home.js): no picture is unpacked while a movement plays. The last lens's 36 came in just as this one began to move, and Safari lost its first frames.
