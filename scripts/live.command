#!/bin/zsh
cd "$(dirname "$0")/.." || exit 1
export PATH="/opt/homebrew/bin:/usr/local/bin:$PATH"
if ! command -v node >/dev/null; then
  echo "Node.js fehlt. Node.js 22 oder neuer installieren."
  read "?Enter zum Schließen"; exit 1
fi
node scripts/open-live.mjs
