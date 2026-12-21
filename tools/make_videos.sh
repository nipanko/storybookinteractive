#!/usr/bin/env bash
# Make the site's two videos (run from the website folder: bash tools/make_videos.sh).
#   assets/video/rooms-loop.mp4    17.5 s muted loop of six ELEMENTZ rooms (slow push-ins, crossfades);
#                                  rooms-loop-phone.mp4 is the same in portrait, for phones
#   assets/video/storybook-film.mp4  the brand film v2 (47 s), web encode with sound
# Sources: _src/renders (3D stills from 3D Creation) and the vault's Brand folder. Nothing is uploaded.
set -euo pipefail
R=_src/renders
OUT=assets/video
mkdir -p "$OUT"

# each shot and where its subject stands (0 = left edge, 1 = right edge): the phone cut crops around it
shots=(Edinburgh1772__CAM_Table:.66 Bowood1774__CAM_Experiment:.58 Paris1886__CAM_Table:.6
       KidsStudyRoom__CAM_Close_Desk:.5 CarbonMine__CAM_Tunnel:.5 ChemistryLab__CAM_Main_Lab:.5)
L=3.5; D=0.7; FPS=30; N=$(python -c "print(round($L*$FPS))")

# rooms <out> <width> <height> <crf>: slow push-ins joined by crossfades, cropped to the frame's shape
rooms() {
  local inputs=() chains="" prev="v0" xf="" i file at x off
  for i in "${!shots[@]}"; do
    file=${shots[$i]%%:*}; at=${shots[$i]##*:}
    inputs+=(-framerate $FPS -loop 1 -t $L -i "$R/$file.png")
    # push in 6% over the shot; even shots drift right, odd shots drift left (x in the zoomed frame)
    if (( i % 2 )); then x="(iw-iw/zoom)*(1-on/$N)"; else x="(iw-iw/zoom)*(on/$N)"; fi
    chains+="[$i:v]crop='min(iw,ih*$2/$3)':ih:'max(0,min(iw-ow,iw*$at-ow/2))':0,scale=$(( $2 * 4 )):-1,zoompan=z='1+0.06*on/$N':x='$x':y='(ih-ih/zoom)/2':d=1:s=$2x$3:fps=$FPS,setsar=1,format=yuv420p[v$i];"
  done
  for i in 1 2 3 4 5; do
    off=$(python -c "print(round($i*($L-$D),3))")
    xf+="[$prev][v$i]xfade=transition=fade:duration=$D:offset=$off[x$i];"; prev="x$i"
  done
  off=$(python -c "print(6*$L-5*$D-0.6)")
  ffmpeg -v error -y "${inputs[@]}" -filter_complex "${chains}${xf}[$prev]fade=t=in:st=0:d=0.6,fade=t=out:st=$off:d=0.6[out]" \
    -map "[out]" -an -c:v libx264 -preset slow -crf "$4" -pix_fmt yuv420p -movflags +faststart "$1"
}
rooms "$OUT/rooms-loop.mp4" 1600 900 30 &
rooms "$OUT/rooms-loop-phone.mp4" 480 854 31 &
wait
# the posters are the first shot itself, so the video fades in over the same picture
python - <<'PY'
from PIL import Image
im = Image.open('_src/renders/Edinburgh1772__CAM_Table.png').convert('RGB')
for w in (640, 1280, 1920):
    im.resize((w, w * 9 // 16), Image.LANCZOS).save(f'assets/img/rooms-poster-{w}.webp', 'WEBP', quality=78, method=6)
w = im.height * 9 // 16; x = round(im.width * .66 - w / 2)
im.crop((x, 0, x + w, im.height)).resize((608, 1080), Image.LANCZOS).save('assets/img/rooms-poster-phone-608.webp', 'WEBP', quality=78, method=6)
PY
[ "${1:-}" = rooms ] && exit   # bash tools/make_videos.sh rooms: leave the brand film alone

FILM="../02 Storybook Interactive/Brand/storybook-brand-film-v2.mp4"
ffmpeg -v error -y -i "$FILM" -c:v libx264 -preset slow -crf 25 -pix_fmt yuv420p -vf scale=1920:-2 \
  -c:a aac -b:a 128k -movflags +faststart "$OUT/storybook-film.mp4"
ffmpeg -v error -y -ss 31.5 -i "$OUT/storybook-film.mp4" -frames:v 1 -vf scale=1280:-1 "assets/img/film-poster-1280.jpg"
ls -la "$OUT" assets/img/rooms-poster-*.webp assets/img/film-poster-1280.jpg
