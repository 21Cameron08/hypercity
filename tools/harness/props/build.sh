#!/bin/bash
S=/tmp/claude-0/-home-user-hypercity/1b6f4ad0-1be7-52ab-9c01-a74a31d025db/scratchpad/props
cat $S/p*.js > /home/user/hypercity/js/art/props.js
printf '})();\n' >> /home/user/hypercity/js/art/props.js
node --check /home/user/hypercity/js/art/props.js
