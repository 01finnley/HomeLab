#!/bin/zsh
cd "$(dirname "$0")/.." || exit 1
export PATH="/opt/homebrew/bin:/usr/local/bin:$PATH"
npm run demo
read "?Enter zum Schließen"
