#!/bin/bash
# Renders each poster HTML to a 3840x2160 PNG with headless Chrome.
C="/c/Program Files/Google/Chrome/Application/chrome.exe"
D=$(cd "$(dirname "$0")" && pwd -W)
for n in "$@"; do
  "$C" --headless=new --hide-scrollbars --force-device-scale-factor=2 --window-size=1920,1080 --virtual-time-budget=4000 --screenshot="$D/../$n.png" "file:///$D/$n.html" 2>/dev/null
done
