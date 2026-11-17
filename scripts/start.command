#!/bin/zsh
cd "$(dirname "$0")/.." || exit 1
export PATH="/opt/homebrew/bin:/usr/local/bin:$PATH"
if ! command -v node >/dev/null; then
  echo "Node.js fehlt. Installiere Node.js 22 oder neuer (LTS) und starte erneut."
  read "?Enter zum Schließen"; exit 1
fi
if [[ ! -f .env ]]; then
  umask 077
  cp .env.example .env
  chmod 600 .env
  echo ".env erstellt. In VS Code öffnen und IDRAC_PASSWORD eintragen; danach erneut starten."
  read "?Enter zum Schließen"; exit 0
fi
npm start
read "?Enter zum Schließen"
