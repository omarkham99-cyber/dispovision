#!/bin/zsh
# viewer_cutout.sh <folder of the camera viewer's renders> : writes assets/dvv/, the camera viewer's pictures for this site.
# The store shows each camera on a light backdrop; this site is dark and shows the camera straight on the page, so here the
# same renders (saved with a see-through background, one folder per camera, one PNG per lens) keep that see-through
# background, in three widths: 480, 800, 1280.
set -e
SRC=$1; OUT=${0:A:h}/../assets/dvv; mkdir -p $OUT
# picture key on the site -> render folder
typeset -A MAP; MAP=(canon-r canon-r fujifilm-gfx fuji-gfx fujifilm-x-t fuji-x-t-black fujifilm-x-t-silver fuji-x-t leica-sl leica-sl lumix-gh lumix-gh lumix-s lumix-s nikon-z nikon-z olympus-om-d olympus-omd sony-a6000 sony-a6000 sony-a7 sony-a7 sony-a7c sony-a7c sony-a7c-silver sony-a7c-silver sony-fx sony-fx)
for k d in ${(kv)MAP}; do
  for p in $SRC/$d/*.png; do
    l=${p:t:r}; [[ $l == *.crop ]] && continue
    b=$OUT/dvv-$k-$l
    magick $p -resize 1280x -quality 82 -define webp:method=6 -define webp:alpha-quality=90 $b.webp
    magick $p -resize 800x -quality 80 -define webp:method=6 -define webp:alpha-quality=90 $b-800.webp
    magick $p -resize 480x -quality 76 -define webp:method=6 -define webp:alpha-quality=85 $b-480.webp
  done
  echo "$k done"
done
