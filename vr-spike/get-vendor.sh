#!/usr/bin/env sh
# Download the exact Three.js build used by this VR demo.
set -eu
THREE_VERSION="0.181.0"
mkdir -p vendor
curl --fail --location --retry 3 --retry-delay 2 "https://cdn.jsdelivr.net/npm/three@0.181.0/build/three.module.min.js" -o vendor/three.module.min.js
curl --fail --location --retry 3 --retry-delay 2 "https://cdn.jsdelivr.net/npm/three@0.181.0/build/three.core.min.js" -o vendor/three.core.min.js
test -s vendor/three.module.min.js
test -s vendor/three.core.min.js
echo "Three.js 0.181.0 ready in $(pwd)/vendor"
