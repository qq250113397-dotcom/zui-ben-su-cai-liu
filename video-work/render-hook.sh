#!/bin/zsh
set -euo pipefail

BASE="/Users/chengwei/zui-ben-su-cai-liu/video-work"
OUT="$BASE/out/hook-final.mp4"
D1=$(ffprobe -v error -show_entries format=duration -of default=noprint_wrappers=1:nokey=1 "$BASE/audio/scenes_hook/scene_01.wav")
D2=$(ffprobe -v error -show_entries format=duration -of default=noprint_wrappers=1:nokey=1 "$BASE/audio/scenes_hook/scene_02.wav")
D3=$(ffprobe -v error -show_entries format=duration -of default=noprint_wrappers=1:nokey=1 "$BASE/audio/scenes_hook/scene_03.wav")
D1_OUT=$(awk -v d="$D1" 'BEGIN { printf "%.3f", d - 0.35 }')
D2_OUT=$(awk -v d="$D2" 'BEGIN { printf "%.3f", d - 0.35 }')
D3_OUT=$(awk -v d="$D3" 'BEGIN { printf "%.3f", d - 0.35 }')

ffmpeg -y \
  -i "$BASE/assets/scene3.mp4" \
  -i "$BASE/assets/scene2.mp4" \
  -i "$BASE/assets/scene1.mp4" \
  -i "$BASE/audio/scenes_hook/scene_01.wav" \
  -i "$BASE/audio/scenes_hook/scene_02.wav" \
  -i "$BASE/audio/scenes_hook/scene_03.wav" \
  -loop 1 -i "$BASE/overlays_hook/scene1.png" \
  -loop 1 -i "$BASE/overlays_hook/scene2.png" \
  -loop 1 -i "$BASE/overlays_hook/scene3.png" \
  -filter_complex "
  [0:v]trim=0:${D1},setpts=PTS-STARTPTS,scale=1080:1920:force_original_aspect_ratio=increase,crop=1080:1920,fps=30,format=yuv420p,fade=t=in:st=0:d=0.28,fade=t=out:st=${D1_OUT}:d=0.35[vbg0];
  [1:v]trim=0:${D2},setpts=PTS-STARTPTS,scale=1080:1920:force_original_aspect_ratio=increase,crop=1080:1920,fps=30,format=yuv420p,fade=t=in:st=0:d=0.35,fade=t=out:st=${D2_OUT}:d=0.35[vbg1];
  [2:v]trim=0:${D3},setpts=PTS-STARTPTS,scale=1080:1920:force_original_aspect_ratio=increase,crop=1080:1920,fps=30,format=yuv420p,fade=t=in:st=0:d=0.35,fade=t=out:st=${D3_OUT}:d=0.35[vbg2];
  [6:v]format=rgba[ov0];
  [7:v]format=rgba[ov1];
  [8:v]format=rgba[ov2];
  [vbg0][ov0]overlay=0:0:shortest=1[v0];
  [vbg1][ov1]overlay=0:0:shortest=1[v1];
  [vbg2][ov2]overlay=0:0:shortest=1[v2];
  [v0][v1][v2]concat=n=3:v=1:a=0[vout];
  [3:a][4:a][5:a]concat=n=3:v=0:a=1[aout]
  " \
  -map "[vout]" -map "[aout]" \
  -c:v libx264 -pix_fmt yuv420p -r 30 -preset veryfast -crf 18 \
  -c:a aac -b:a 192k -shortest \
  "$OUT"

echo "$OUT"
