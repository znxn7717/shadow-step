#!/bin/bash
# Headless browser smoke-test: run the 44-case gameplay suite against dist/shadow-step.html.
# Requires: node, agent-browser (or any headless Chrome CLI able to `open`/`eval` a file URL).
set -e
cd "$(dirname "$0")/.."
node scripts/run_tests.js
