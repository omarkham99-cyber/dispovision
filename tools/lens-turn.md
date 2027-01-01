# The turning lens on the home page

Main lens: Classic Burnt Orange (Owen, 1-1: "Make the orange lense the main, not yellow"). The lens is the turning one on the first page and the large one at the bottom of the home page.

The camera moves around the lens and the lights stay with the lens; never turn the lens under fixed lights.

Both movements work the same way: a few pictures, and home.js (`Seq`, `to(angle)`) turns the two pictures on either side of an angle to that very angle and fades them, each part of the lens (side in slices, front, cone, glass: `LAYERS` in `lens_spin_move.py`) around its own middle and cut to its own circle. So every screen refresh gets its own angle, however slow the movement is. Pictures are unpacked as they arrive, never while the lens turns.

Every picture is rendered by `lens_spin_render.py`, with the environment in `lens_turn.sh` plus:

    L=(BORDER=0.2,0.2,0.8,0.8 ORBIT=1 PUPIL_R=6.95 DEVICE=GPU HOUSING="#123457" IRIS="#123457")      # the color comes from the poses

It also makes the rim of the glass matte black and puts a black floor with a pure black hole behind the glass (`FIX`). Without that, the big light shows in the rim as a white circle that gets drawn around the iris near the flat end (Owen, 1-1).

At most 50 pictures in one run: a run of more than about 55 once lost the color of the insert.

## The first page (`hero5-l`, `hero5-s`, `hero-rest4.webp`, `side.json`)

The page always comes up with the lens flat; it turns away (yaw 27.164) only when SOFTWARE is the one picked (Owen, 1-1: "when I reload the page, the lens should start face open, then turn close if its not selected"). A mouse over it turns it flat again. 19 pictures, evenly spaced (1.5 degrees). The speed is `K` of the spring in home.js, `turnHero`: 7.5 takes 1.4 s.

    python3 tools/lens_side_pack.py --poses > side.json         # render with SEQ=side.json, 96 samples, 186 %
    python3 tools/lens_side_pack.py <pictures> assets/home      # packs the pictures and writes side.json for the page

Picture 18 (flat) is also the background of `#dvh-hero-seq` in home.css, there before the script runs.

## The spin at the end of the lens part, like a prize wheel (`spin4-l`, `spin4-s`, `spin4-rest.webp`, `spin4.json`)

Owen, 1-1: "make it cycle through more colors as it spins, as the spin slows down, the rate the colors fade change too"; "the moment you see the last lens, it should be spinning and changing colors"; "it should end on black"; "if you scroll up a section, it should be reset so when you scroll down it does the spin again".

Two turns, leaning to the side and back: red, pink, blue, teal, green, yellow, burnt orange, black. The color belongs to the angle, so the fades slow down with the wheel. The two turns also close into a loop: the last fade has pictures to black (`end`) and pictures back to red (`loop`). home.js goes around the loop at full speed from before the lens's first edge shows until it is well in view, then takes the way to the end: 2.9 to 5.7 s. All of it is in `lens_spin_move.py`; the player is `wheelCv` in home.js.

    python3 tools/lens_spin_move.py > poses.json                # 138 poses; render with SEQ=poses.json, 48 samples, 130 %
    python3 tools/lens_spin_mix.py <pictures>                   # packs the ones the page gets (`ship`) and writes spin4.json
    python3 tools/lens_spin_move.py --page where.json > assets/home/spin4.json    # spin4.json alone; WHERE=1 makes lens_spin_render.py write only where.json (7 s)

The page gets 73 of the 138: 15 degrees apart in the fast part, 5 or more in the slow one. The first 42 pass too fast to need the large size, so they exist only in `spin4-s` (`data-soft`). That is 4 MB on a computer and 2 MB on a phone; all 138 in both sizes were 17 MB.
`spin4-rest.webp`: the black lens, flat, rendered at 186 %, 96 samples; it lies under the canvas and has to match the last picture.

## Before publishing

- New pictures go in folders with a new name, so a browser never mixes two sets; then change the names in `src/home.html`, `assets/home.css`, and the two pack scripts. Raise `?v=` at `data-move` when a JSON file changes.
- Look at all pictures on one sheet, then half way between two pictures at the steepest lean: a double edge there means a circle or a depth in `LAYERS` is off.
- Measure in Safari's engine too, with nothing else using the graphics chip.
