#!/usr/bin/env bash
# ObulamuLink — local MVP quick start (macOS / Linux)
# Usage: bash scripts/quickstart.sh
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
FRONTEND="$ROOT/frontend"

echo "== ObulamuLink MVP quick start =="
command -v node >/dev/null || { echo "Node.js 20.19+/22.12+ is required."; exit 1; }
echo "Node: $(node --version)  npm: $(npm --version)"

cd "$FRONTEND"
[ -d node_modules ] || npm install
echo "Starting the dev server at http://localhost:5173"
npm run dev
