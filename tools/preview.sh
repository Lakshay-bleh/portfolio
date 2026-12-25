#!/bin/sh
# build and copy to the folder served on 127.0.0.1:4181
cd "$(dirname "$0")/.." && npx vite build 2>&1 | grep -E 'error|Error|index-.*js|✓' ; rm -rf ~/.cache/portfolio-duck/* && cp -r dist/. ~/.cache/portfolio-duck/
