#!/bin/zsh
cd "$(dirname "$0")/.." || exit 1
node scripts/devices-setup.mjs
printf '\nEnter zum Schließen …'
read
