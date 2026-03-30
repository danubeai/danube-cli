#!/usr/bin/env bash
set -euo pipefail

# Bundle with Bun targeting Node
bun build bin/danube.ts --outdir dist --target node --format esm --external chalk --external commander

# Strip Bun shebang/comments, add Node shebang
tail -n +3 dist/danube.js > dist/danube.mjs
rm dist/danube.js

# Prepend Node shebang
printf '#!/usr/bin/env node\n' | cat - dist/danube.mjs > dist/tmp
mv dist/tmp dist/danube.mjs
chmod +x dist/danube.mjs

echo "Built dist/danube.mjs"
