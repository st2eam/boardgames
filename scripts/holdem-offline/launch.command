#!/bin/zsh
set -eu
cd -- "$0:A:h"
# A double-click from Finder can start a shell without the user's Node path.
for bin in "${commands[node]:-}" /opt/homebrew/bin/node /usr/local/bin/node "$HOME"/.nvm/versions/node/v*/bin/node(NOn); do
  if [[ -x "$bin" ]] && "$bin" -e 'process.exit(Number(process.versions.node.split(".")[0]) >= 18 ? 0 : 1)'; then
    exec "$bin" ./server.mjs "$@"
  fi
done
echo '请安装 Node.js 18 或更新版本。Node.js 18+ is required.'
exit 1
