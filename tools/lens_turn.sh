#!/bin/zsh
# usage: run_seq.sh <out dir> <seq json> <samples> <pct> NAME=value ...   (the recipe of 2026-12-20; DEVICE=CPU unless given)
A=/Users/owenmarkham/Documents/Codex/2026-12-05/can/dv-viewer/assets
B="/Users/owenmarkham/Desktop/Film Buisness/Color Precision/Assets/Product Canisters/Blender Files/Kodak Case-2-4.blend"
O=$1; J=$2; S=$3; PCT=$4; shift 4
COMMON=(INSERT_Z=1.0 HOUSING_PRINT_ROT=-6.923 GAP_ANGLE=0 HOUSING_FIRST=$A/housing_first_round.obj HOUSING_TOP=9.7 PAINT_OBJ=$A/dv-paint.obj LENS_ROT=-63.9 INSERT_ROT=-162.8 PEI="vs=4.5,bs=0.55" DEVICE=CPU PCT=$PCT LENS_LIFT=1 LENS_OBJ=$A/lens_smooth.obj)
exec env $COMMON SEQ=$J "$@" nice -n 10 /Applications/Blender.app/Contents/MacOS/Blender -b "$B" --python $A/render_seq.py -- "$O" $S "$A/housing-sony-dv.npz"
