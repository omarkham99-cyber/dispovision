# The turning lens on the home page

Main lens: Classic Burnt Orange (Owen, 1-1: "Make the orange lense the main, not yellow"). The lens is the turning one on the first page and the large one at the bottom of the home page.

The camera moves around the lens and the lights stay with the lens; never turn the lens under fixed lights.

Both movements work the same way: a few pictures, and home.js (`Seq`, `to(angle)`) turns the two pictures on either side of an angle to that very angle and fades them, each part of the lens (side in slices, front, cone, glass: `LAYERS` in `lens_spin_move.py`) around its own middle and cut to its own circle. So every screen refresh gets its own angle, however slow the movement is. Pictures are unpacked as they arrive, never while the lens turns.

Every picture is rendered by `lens_spin_render.py`, with the environment in `lens_turn.sh` plus:

    L=(BORDER=0.2,0.2,0.8,0.8 ORBIT=1 PUPIL_R=6.95 DEVICE=GPU HOUSING="#123457" IRIS="#123457")      # the color comes from the poses

It also makes the rim of the glass matte black and puts a black floor with a pure black hole behind the glass (`FIX`). Without that, the big light shows in the rim as a white circle that gets drawn around the iris near the flat end (Owen, 1-1).

At most 50 pictures in one run: a run of more than about 55 once lost the color of the insert.

## The first page (`hero5-l`, `hero5-s`, `hero-rest4.webp`, `side.json`)

Flat while LENS is picked, turned away (yaw 27.164) while SOFTWARE is; a mouse over it turns it flat again (Owen, 1-1). 19 pictures, evenly spaced (1.5 degrees). The speed is `K` of the spring in home.js, `turnHero`: 7.5 takes 1.4 s.

    python3 tools/lens_side_pack.py --poses > side.json         # render with SEQ=side.json, 96 samples, 186 %
    python3 tools/lens_side_pack.py <pictures> assets/home      # packs the pictures and writes side.json for the page

Picture 00 is also the background of `#dvh-hero-seq` in home.css, and `hero-rest4.webp` the picture under the spin at the bottom.

## The spin at the end of the lens part, like a prize wheel (`spin3-l`, `spin3-s`, `spin3.json`)

Owen, 1-1: "make it cycle through more colors as it spins, and the spin could last a bit longer, as the spin slows down, the rate the colors fade change too". Two turns in 4.4 s that only get slower, leaning to the side and back, front always in view:
red, pink, blue, teal, green, yellow, and the main one, burnt orange. The color belongs to the angle, so the fades slow down with the wheel. All of it is in `lens_spin_move.py`. 124 pictures, 7.5 degrees apart and closer toward the end.

    python3 tools/lens_spin_move.py > poses.json                # render with SEQ=poses.json, 48 samples, 130 %
    python3 tools/lens_spin_mix.py <pictures>                   # packs the pictures and writes spin3.json
    python3 tools/lens_spin_move.py --page where.json > assets/home/spin3.json    # spin3.json alone; WHERE=1 makes lens_spin_render.py write only where.json (7 s)

## Before publishing

- New pictures go in folders with a new name, so a browser never mixes two sets; then change the names in `src/home.html`, `assets/home.css`, and the two pack scripts. Raise `?v=` at `data-move` when a JSON file changes.
- Look at all pictures on one sheet, then half way between two pictures at the steepest lean: a double edge there means a circle or a depth in `LAYERS` is off.
- Measure in Safari's engine too, with nothing else using the graphics chip.
