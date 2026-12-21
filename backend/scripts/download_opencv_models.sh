#!/usr/bin/env bash
# Download the ONNX models used by FACE_PROVIDER=opencv from the official
# opencv_zoo repository (Apache 2.0):
#   - YuNet face detector        face_detection_yunet_2023mar.onnx
#   - SFace face recognizer      face_recognition_sface_2021dec.onnx
#
# Usage: scripts/download_opencv_models.sh [target_dir]   (default: backend/models)
#
# Set YUNET_SHA256 / SFACE_SHA256 to pin the expected checksums; when they are
# empty the script prints the computed checksum so you can pin it.
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
TARGET_DIR="${1:-"$SCRIPT_DIR/../models"}"

ZOO="https://github.com/opencv/opencv_zoo/raw/main/models"
YUNET_URL="$ZOO/face_detection_yunet/face_detection_yunet_2023mar.onnx"
SFACE_URL="$ZOO/face_recognition_sface/face_recognition_sface_2021dec.onnx"

# TODO: pin the official checksums after the first verified download.
YUNET_SHA256="${YUNET_SHA256:-}"
SFACE_SHA256="${SFACE_SHA256:-}"

mkdir -p "$TARGET_DIR"
# Model files are binary artifacts: never commit them.
printf '*\n' > "$TARGET_DIR/.gitignore"

download() {
  local url="$1" file="$2" expected="$3"
  local path="$TARGET_DIR/$file"

  if [[ ! -s "$path" ]]; then
    echo "Downloading $file"
    curl --fail --location --silent --show-error --output "$path.part" "$url"
    mv "$path.part" "$path"
  else
    echo "$file already present"
  fi

  local actual
  actual="$(sha256sum "$path" | cut -d' ' -f1)"
  if [[ -z "$expected" ]]; then
    echo "  sha256 $actual (not pinned)"
  elif [[ "$actual" != "$expected" ]]; then
    echo "  sha256 mismatch for $file: expected $expected, got $actual" >&2
    rm -f "$path"
    exit 1
  else
    echo "  sha256 OK"
  fi
}

download "$YUNET_URL" face_detection_yunet_2023mar.onnx "$YUNET_SHA256"
download "$SFACE_URL" face_recognition_sface_2021dec.onnx "$SFACE_SHA256"

echo "Models ready in $TARGET_DIR"
