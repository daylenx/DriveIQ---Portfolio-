#!/bin/bash
set -e
echo "Building web bundle..."
npx expo export --platform web --output-dir dist/web
echo "Web build complete"
