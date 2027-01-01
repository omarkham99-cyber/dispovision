# The turning lens on the home page

Main lens: Classic Burnt Orange (Owen, 1-1: "Make the orange lense the main, not yellow"). The lens is the turning one on the first page and the large one at the bottom of the home page.

The camera moves around the lens and the lights stay with the lens; never turn the lens under fixed lights.

    cd <work folder>
    # the turn: yaw 140 to 0, easing out, 96 entries; the page only asks for 40 to 95
    python3 -c "import json; N=96; json.dump([dict(yaw=round(140*(1-i/(N-1))**3,3)) for i in range(N)],open('hero96.json','w'))"
    python3 -c "import json; N=48; json.dump([dict(yaw=round(140*(1-i/(N-1))**3,3)) for i in range(N)],open('hero.json','w'))"
    L=(BORDER=0.2,0.2,0.8,0.8 ORBIT=1 HOUSING="#b7561f" IRIS="#b7561f" PUPIL_R=6.95 DEVICE=GPU)
    tools/lens_turn.sh $PWD/rest $PWD/hero.json 128 186 $L FRAMES=47                                  # the resting picture
    tools/lens_turn.sh $PWD/turn $PWD/hero96.json 64 160 $L FRAMES=$(seq -s, 40 67 | sed 's/,$//')    # two runs: a run of more than about 55 pictures once lost the color of the insert
    tools/lens_turn.sh $PWD/turn $PWD/hero96.json 64 160 $L FRAMES=$(seq -s, 68 95 | sed 's/,$//')
    python3 tools/lens_turn_encode.py turn rest/f047.png out                                          # needs PIL

Look at all 56 pictures on one sheet before publishing. New pictures go in folders with a new name (`hero4-l`, `hero4-s`, `hero-rest3.webp`), so a browser never mixes two colors; then change the names in `src/home.html` (canvas and the picture at the bottom) and `assets/home.css` (three backgrounds).

On the first page the lens is flat while LENS is picked, and turns back to where it stands when the page loads (yaw 31) while it is not; a mouse over it turns it flat again (Owen, 1-1). home.js, `turnHero`; the pictures are the turn's own.

## The spin at the end of the lens part, like a prize wheel (`spin2-l`, `spin2-s`, `spin2.json`, January 1, 2027)

Owen, 1-1: "make it cycle through more colors as it spins, and the spin could last a bit longer, as the spin slows down, the rate the colors fade change too". Two turns in 4.4 s that only get slower, leaning to the side and back, front always in view:
red, pink, blue, teal, green, yellow, and the main one, burnt orange. The color belongs to the angle, so the fades slow down with the wheel. All of it is in `lens_spin_move.py`.

124 pictures, 7.5 degrees apart and closer toward the end. home.js turns the two pictures on either side of the angle to that very angle and fades them, each part of the lens (side in slices, front, cone, glass) around its own middle and cut to its own circle.

    python3 tools/lens_spin_move.py > poses.json
    # the same environment as lens_turn.sh, with SEQ=poses.json HOUSING="#123457" IRIS="#123457" ORBIT=1 PUPIL_R=6.95 BORDER=0.2,0.2,0.8,0.8, and lens_spin_render.py in place of render_seq.py; 130 %, 48 samples, at most 50 pictures in one run
    python3 tools/lens_spin_mix.py ...                                   # packs the webp pictures and writes spin2.json
    python3 tools/lens_spin_move.py --page where.json > assets/home/spin2.json    # spin2.json alone; WHERE=1 makes lens_spin_render.py write only where.json (7 s)

Raise `?v=` at `data-move` in `src/home.html` when spin2.json changes. New pictures: a folder with a new name. Look half way between two pictures at the steepest lean: a double edge there means a circle or a depth in LAYERS is off.
