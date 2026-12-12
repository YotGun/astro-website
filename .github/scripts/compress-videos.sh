#!/usr/bin/env bash
# Re-encodes videos into small, web-friendly files, keeping each file's name and extension.
#
#   compress-videos.sh <file>...
#
# - At most 1280 px wide and 30 fps; H.264 (mp4/mov/m4v) or VP9 (webm).
# - Audio is kept (as 96 kbps AAC/Opus) when the video has any.
# - Each output is tagged "web-optimized" so it is never compressed twice.
# - A file is only replaced when the new version is smaller.
set -euo pipefail

TAG="web-optimized"
changed=0

for file in "$@"; do
	[ -f "$file" ] || continue

	if ffprobe -v error -show_entries format_tags=comment -of csv=p=0 "$file" | grep -q "$TAG"; then
		echo "skip  $file (already compressed)"
		continue
	fi

	ext="${file##*.}"
	ext_lower="$(echo "$ext" | tr '[:upper:]' '[:lower:]')"
	tmp="$(mktemp --suffix=".$ext_lower")"

	video_filter="scale='min(1280,iw)':-2"
	case "$ext_lower" in
		webm)
			codec=(-c:v libvpx-vp9 -crf 36 -b:v 0 -row-mt 1 -c:a libopus -b:a 96k)
			;;
		mp4 | m4v | mov)
			codec=(-c:v libx264 -preset slow -crf 28 -pix_fmt yuv420p -c:a aac -b:a 96k -movflags +faststart)
			;;
		*)
			echo "skip  $file (unsupported type)"
			rm -f "$tmp"
			continue
			;;
	esac

	ffmpeg -hide_banner -loglevel error -y -i "$file" \
		-vf "$video_filter" -fpsmax 30 "${codec[@]}" \
		-metadata comment="$TAG" "$tmp"

	before=$(stat -c %s "$file")
	after=$(stat -c %s "$tmp")
	if [ "$after" -lt "$before" ]; then
		mv "$tmp" "$file"
		changed=1
		echo "done  $file: $((before / 1024)) KB -> $((after / 1024)) KB"
	else
		rm -f "$tmp"
		echo "keep  $file (new version was not smaller)"
	fi
done

if [ -n "${GITHUB_OUTPUT:-}" ]; then
	echo "changed=$changed" >>"$GITHUB_OUTPUT"
fi
