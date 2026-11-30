#!/bin/bash
# usage: run.sh name kinds [vars] [scale]
cd "$(dirname "$0")"
F=/home/user/hypercity/js/art/furn_home.js
if tail -n 3 "$F" | grep -q '^})();'; then cp "$F" furn_home_test.js; else (cat "$F"; echo '})();') > furn_home_test.js; fi
node --check furn_home_test.js || exit 1
node shot.js "$@"
