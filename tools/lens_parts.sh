#!/bin/zsh
# The parts of the lens, rendered one by one (see lens-parts.md). lens_parts.sh OUT SAMPLES PCT LAYERS MOMENTS [NAME=value ...]     as on the page: lens_parts.sh <out>/full 64 279 housing,insert,inner,glass 0,18,24,...
H=${0:A:h}; A=/Users/owenmarkham/Documents/Codex/2026-12-05/can/dv-viewer/assets
B="/Users/owenmarkham/Desktop/Film Buisness/Color Precision/Assets/Product Canisters/Blender Files/Kodak Case-2-4.blend"
mkdir -p $1; O=${1:A}; N=$2; PCT=$3; L=$4; F=$5; shift 5
exec env INSERT_Z=1.0 HOUSING_PRINT_ROT=-6.923 GAP_ANGLE=0 HOUSING_FIRST=$A/housing_first_round.obj HOUSING_TOP=9.7 PAINT_OBJ=$A/dv-paint.obj LENS_ROT=-63.9 INSERT_ROT=-162.8 PEI="vs=4.5,bs=0.55" DEVICE=GPU PCT=$PCT LENS_LIFT=1 LENS_OBJ=$A/lens_smooth.obj \
 BORDER=0.2,0.2,0.8,0.8 ORBIT=1 HOUSING="#f3f3f1" IRIS="#0f5ea0" PAINT_COLOR="#c8102e" SEQ=$H/lens-parts/poses.json SEQ_SRC=$A LAYERS=$L FRAMES=$F "$@" nice -n 10 /Applications/Blender.app/Contents/MacOS/Blender -b "$B" --python $H/lens_parts_render.py -- "$O" $N "$A/housing-sony-dv.npz"
