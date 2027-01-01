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

## The spin at the end of the lens part (`spin1-l`, `spin1-s`, January 1, 2027)

One turn around the lens's own axis, leaning to the side and back, front always in view; 120 pictures evenly spaced in time (home.js plays them in 2 s), from blue (#0f5ea0) through yellow (#f0c940) to burnt orange (#b7561f), ending on `hero-rest3.webp`.
`lens_spin_move.py 120` prints the poses (`colors(p)`: how much of each color a picture has). Each color is rendered with `lens_turn.sh` only where it is seen (blue 0-38, yellow 27-75, burnt orange 57-106 and 107-119; never more than 50 in one run), 130 %, 48 samples,
`BORDER=0.2,0.2,0.8,0.8 ORBIT=1 PUPIL_R=6.95`, into `f-blue`, `f-yellow`, `f-burnt`. `lens_spin_mix.py <first> <last>`, run beside them, fades them together and saves the webp pictures. New pictures: a folder with a new name.
