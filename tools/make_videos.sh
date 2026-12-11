#!/usr/bin/env bash
# Make the site's two videos (run from the website folder: bash tools/make_videos.sh).
#   assets/video/rooms-loop.mp4    17.5 s muted loop of six ELEMENTZ rooms (slow push-ins, crossfades)
#   assets/video/storybook-film.mp4  the brand film v2 (47 s), web encode with sound
# Sources: _src/renders (3D stills from 3D Creation) and the vault's Brand folder. Nothing is uploaded.
set -euo pipefail
R=_src/renders
OUT=assets/video
mkdir -p "$OUT"

shots=(KidsStudyRoom__CAM_Close_Desk Edinburgh1772__CAM_Experiment Bowood1774__CAM_Experiment
       Paris1886__CAM_Experiment CarbonMine__CAM_Tunnel ChemistryLab__CAM_Main_Lab)
L=3.5; D=0.7; FPS=30; N=$(python -c "print(round($L*$FPS))")
inputs=(); chains=""
for i in "${!shots[@]}"; do
  inputs+=(-framerate $FPS -loop 1 -t $L -i "$R/${shots[$i]}.png")
  # push in 6% over the shot; even shots drift right, odd shots drift left (x in the zoomed frame)
  if (( i % 2 )); then x="(iw-iw/zoom)*(1-on/$N)"; else x="(iw-iw/zoom)*(on/$N)"; fi
  chains+="[$i:v]scale=7680:-1,zoompan=z='1+0.06*on/$N':x='$x':y='(ih-ih/zoom)/2':d=1:s=1920x1080:fps=$FPS,setsar=1,format=yuv420p[v$i];"
done
prev="v0"; xf=""
for i in 1 2 3 4 5; do
  off=$(python -c "print(round($i*($L-$D),3))")
  xf+="[$prev][v$i]xfade=transition=fade:duration=$D:offset=$off[x$i];"; prev="x$i"
done
total=$(python -c "print(6*$L-5*$D)")
fade_out=$(python -c "print($total-0.6)")
ffmpeg -v error -y "${inputs[@]}" -filter_complex "${chains}${xf}[$prev]fade=t=in:st=0:d=0.6,fade=t=out:st=$fade_out:d=0.6[out]" \
  -map "[out]" -an -c:v libx264 -preset slow -crf 28 -pix_fmt yuv420p -movflags +faststart "$OUT/rooms-loop.mp4"
# the poster is the loop's first full frame (after the fade in)
ffmpeg -v error -y -ss 0.8 -i "$OUT/rooms-loop.mp4" -frames:v 1 -vf scale=1920:-1 "$OUT/rooms-loop-poster.png"
python -c "from PIL import Image; im=Image.open('$OUT/rooms-loop-poster.png').convert('RGB'); [im.resize((w, w*9//16), Image.LANCZOS).save(f'assets/img/rooms-poster-{w}.webp', 'WEBP', quality=78, method=6) for w in (640, 1280, 1920)]"
rm "$OUT/rooms-loop-poster.png"

FILM="../02 Storybook Interactive/Brand/storybook-brand-film-v2.mp4"
ffmpeg -v error -y -i "$FILM" -c:v libx264 -preset slow -crf 25 -pix_fmt yuv420p -vf scale=1920:-2 \
  -c:a aac -b:a 128k -movflags +faststart "$OUT/storybook-film.mp4"
ffmpeg -v error -y -ss 31.5 -i "$OUT/storybook-film.mp4" -frames:v 1 -vf scale=1280:-1 "assets/img/film-poster-1280.jpg"
ls -la "$OUT" assets/img/rooms-poster-*.webp assets/img/film-poster-1280.jpg
