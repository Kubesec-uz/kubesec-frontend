#!/bin/sh
# Generates a ~30 s local HLS test stream (VOD) for the lesson player in development:
# testsrc2 video + 440 Hz sine audio, H.264/AAC in fMP4 segments (.m4s, not .ts: TypeScript
# tooling would read .ts segments as source files), 6 s each. Where ffmpeg has no x264 (Fedora),
# VP9/Opus is used; hls.js plays it, and so does Playwright's Chromium, which has no H.264.
#
#   pnpm --filter @kubesec/web dev:hls   →  public/dev-hls/lesson.m3u8
#   .env.local: NEXT_PUBLIC_LESSON_HLS_URL=/dev-hls/lesson.m3u8
#
# The output is dev-only: git-ignored, excluded from the Docker build context (.dockerignore),
# and never copied into the image (the image ships .next/standalone and .next/static only).
set -eu
command -v ffmpeg >/dev/null || { echo "ffmpeg is required (macOS: brew install ffmpeg)" >&2; exit 1; }
out="$(cd "$(dirname "$0")/.." && pwd)/public/dev-hls"
rm -rf "$out"
mkdir -p "$out"
if ffmpeg -hide_banner -encoders 2>/dev/null | grep -q libx264; then
  video="-c:v libx264 -profile:v main -preset veryfast -crf 28 -sc_threshold 0"
  audio="-c:a aac"
else
  video="-c:v libvpx-vp9 -deadline realtime -cpu-used 8 -b:v 1M"
  audio="-c:a libopus"
fi
# shellcheck disable=SC2086 # the codec options are separate words
ffmpeg -hide_banner -loglevel error \
  -f lavfi -i "testsrc2=size=1280x720:rate=30:duration=30" \
  -f lavfi -i "sine=frequency=440:sample_rate=48000:duration=30" \
  $video -pix_fmt yuv420p -g 60 -keyint_min 60 \
  $audio -b:a 96k -ac 2 \
  -f hls -hls_time 6 -hls_playlist_type vod -hls_segment_type fmp4 \
  -hls_fmp4_init_filename lesson-init.mp4 -hls_segment_filename "$out/lesson-%02d.m4s" \
  "$out/lesson.m3u8"
echo "wrote $out/lesson.m3u8 ($(ls "$out" | grep -c '\.m4s$') segments, $(du -sh "$out" | cut -f1))"
