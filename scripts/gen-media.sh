#!/usr/bin/env bash
# Generates the 10 second UK artist audio + video clips used by member tasks.
set -euo pipefail
cd "$(dirname "$0")/.."
MEDIA="client/public/media"
mkdir -p "$MEDIA"
FONT="/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf"
FONT_R="/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf"

# Union Jack raster (used as video background)
convert -background none "$MEDIA/flag-uk.svg" -resize 960x540 -gravity center -extent 960x540 "$MEDIA/.flag-bg.png"

# --- 6 audio clips (10 seconds each) ---
freqs=(220 262 294 330 349 392)
for i in 1 2 3 4 5 6; do
  f=${freqs[$((i-1))]}
  ffmpeg -hide_banner -loglevel error -y \
    -f lavfi -i "aevalsrc='0.30*sin(2*PI*${f}*pow(2,floor(mod(t*2,4))*3/12)*t)+0.16*sin(2*PI*${f}*2*pow(2,floor(mod(t*4,3))*2/12)*t)+0.05*sin(2*PI*${f}*0.5*t)':s=44100:d=10" \
    -af "aecho=0.8:0.75:40|90:0.35|0.22,afade=t=in:st=0:d=0.25,afade=t=out:st=9.1:d=0.9,volume=0.85" \
    -c:a libmp3lame -b:a 80k -t 10 "$MEDIA/audio-${i}.mp3"
done

# --- 6 video clips (10 seconds each, Union Jack stage + artist name) ---
names=("ALBION BEATS|Camden Nights" "BRISTOL WAVES|Harbour Flow" "LIVERPOOL SOUND|Mersey Beat" "BRIGHTON PULSE|Pier Sunset" "OXFORD STRINGS|Dreaming Spires" "WELSH DRAGONS|Cardiff Roar")
audios=(2 3 4 5 6 1)
for i in 1 2 3 4 5 6; do
  entry="${names[$((i-1))]}"
  artist="${entry%%|*}"
  title="${entry##*|}"
  a=${audios[$((i-1))]}
  ffmpeg -hide_banner -loglevel error -y \
    -loop 1 -t 10 -i "$MEDIA/.flag-bg.png" -i "$MEDIA/audio-${a}.mp3" \
    -filter_complex "\
[0:v]scale=1280:720,zoompan=z='min(zoom+0.0009,1.22)':d=150:x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':s=480x270:fps=15,drawbox=x=0:y=0:w=480:h=270:color=0x021030@0.42:t=fill,\
drawbox=x=0:y=178:w=480:h=92:color=0x011030@0.72:t=fill,\
drawtext=fontfile=${FONT}:text='${artist}':fontsize=22:fontcolor=white:x=18:y=196,\
drawtext=fontfile=${FONT_R}:text='${title} - 10 SEC - UK':fontsize=14:fontcolor=0xffd76e:x=18:y=226[v0];\
[1:a]showwaves=s=480x60:mode=cline:colors=0xffd76e@0.85[w];\
[v0][w]overlay=x=0:y=110:format=auto,format=yuv420p[v]" \
    -map "[v]" -map 1:a -t 10 -r 15 \
    -c:v libx264 -preset veryfast -crf 33 -pix_fmt yuv420p \
    -c:a aac -b:a 64k -movflags +faststart "$MEDIA/video-${i}.mp4"
done

rm -f "$MEDIA/.flag-bg.png"
ls -la "$MEDIA" | sed -n '1,60p'
