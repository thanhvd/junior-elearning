#!/usr/bin/env bash
# Synthetic voice fixtures for the Speaking Coach benchmark (p6-model-spike D4). macOS only: `say` (en-GB voices),
# `afconvert`, `ffmpeg`. Reads fixtures/voice/utterances.json, writes test-results/voice/<id>.wav (gitignored, never
# committed, never in dist/). Clean speech: 16 kHz mono 16-bit. Quality set: silence, white noise, −30 dB, clipped,
# 44.1 kHz / 48 kHz stereo. Adult synthetic voices only: they never stand in for the child-voice benchmark (PHASE-6 §11.1).
#
#   scripts/make-voice-fixtures.sh          make the missing files
#   scripts/make-voice-fixtures.sh --force  make every file again
set -euo pipefail
cd "$(dirname "$0")/.."
for t in say afconvert ffmpeg node; do command -v "$t" >/dev/null || { echo "make-voice-fixtures: needs $t (macOS + ffmpeg)" >&2; exit 1; }; done

OUT=test-results/voice
TMP="$OUT/.tmp"
trap 'rm -rf "$TMP"' EXIT
mkdir -p "$OUT" "$TMP"
force="${1:-}"

# id|condition|voice|seconds|from|text, one line per utterance ("|" and not a tab: read would merge empty tab fields)
node -e '
for (const u of require("./fixtures/voice/utterances.json").utterances)
  console.log([u.id, u.condition, u.voice ?? "", u.seconds ?? "", u.from ?? "", u.text.replace(/\s+/g, " ")].join("|"))
' >"$TMP/list.tsv"

ff() { ffmpeg -nostdin -loglevel error -y "$@"; }
speak() { # voice text -> 16 kHz mono 16-bit WAV. `say` starts at the first sample; a tap-to-speak recording starts before
  # the voice, and Whisper drops the first sound without it ("teddy bear" → "Eddie Bell"), so 0.5 s of silence goes first.
  local try pid
  for try in 1 2 3; do # `say` now and then hangs: give it 20 s, then try again
    rm -f "$TMP/s.aiff"
    say -v "$1" -o "$TMP/s.aiff" -- "$2" </dev/null & pid=$!
    for _ in $(seq 40); do kill -0 "$pid" 2>/dev/null || break; sleep 0.5; done
    if kill -0 "$pid" 2>/dev/null; then kill "$pid"; wait "$pid" 2>/dev/null || true; continue; fi
    wait "$pid" && [ -s "$TMP/s.aiff" ] && break
  done
  [ -s "$TMP/s.aiff" ] || { echo "make-voice-fixtures: say failed for \"$2\" ($1)" >&2; exit 1; }
  afconvert -f WAVE -d LEI16@16000 -c 1 "$TMP/s.aiff" "$TMP/s.wav"
  ff -i "$TMP/s.wav" -af "adelay=500:all=1" -c:a pcm_s16le "$3"
}

made=0
# Clean speech first: the quality set is made from it.
for pass in clean derived; do
  while IFS="|" read -r id cond voice secs from text; do
    [ "$pass" = clean ] && [ "$cond" != clean ] && continue
    [ "$pass" = derived ] && [ "$cond" = clean ] && continue
    out="$OUT/$id.wav"
    [ -f "$out" ] && [ "$force" != --force ] && continue
    src="$OUT/$from.wav"
    case "$cond" in
      clean) speak "$voice" "$text" "$out" ;;
      silence) ff -f lavfi -i "anullsrc=r=16000:cl=mono" -t "$secs" -c:a pcm_s16le "$out" ;;
      noise) ff -f lavfi -i "anoisesrc=r=16000:color=white:amplitude=0.3" -t "$secs" -ac 1 -c:a pcm_s16le "$out" ;;
      quiet) ff -i "$src" -af "volume=-30dB" -c:a pcm_s16le "$out" ;;
      # +30 dB saturates the 16-bit samples: well over 3% of the frames end at |x| ≥ 0.99.
      clipped) ff -i "$src" -af "volume=30dB" -c:a pcm_s16le "$out" ;;
      stereo44) ff -i "$src" -ar 44100 -ac 2 -c:a pcm_s16le "$out" ;;
      stereo48) ff -i "$src" -ar 48000 -ac 2 -c:a pcm_s16le "$out" ;;
      *) echo "make-voice-fixtures: unknown condition $cond ($id)" >&2; exit 1 ;;
    esac
    made=$((made + 1))
  done <"$TMP/list.tsv"
done
echo "make-voice-fixtures: $made made, $(ls "$OUT"/*.wav | wc -l | tr -d ' ') WAV files in $OUT"
