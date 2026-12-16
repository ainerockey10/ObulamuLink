#!/usr/bin/env bash
# ObulamuLink — pre-push verification
# Builds the frontend and, when Python/Django are available, runs backend tests.
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"

echo "== Frontend: production build =="
cd "$ROOT/frontend"
npm run build
npm audit --omit=dev

echo "== Backend: tests (if available) =="
cd "$ROOT/backend"
if command -v python3 >/dev/null 2>&1 && python3 -c 'import django' >/dev/null 2>&1; then
  python3 -m pytest -q || python3 manage.py test
else
  echo "Python/Django not installed here — backend tests skipped. Run in the team environment."
fi

echo "== Verification complete =="
