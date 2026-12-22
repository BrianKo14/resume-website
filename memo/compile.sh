#!/bin/bash

# Builds memo/g/ (generalist) and memo/t/ (technical) from template.html. Each version
# keeps the shared text plus its own "<!-- if VERSION --> … <!-- end -->" blocks.

set -euo pipefail
cd "$(dirname "$0")"

for version in generalist technical; do
	dir="${version:0:1}"
	mkdir -p "$dir"
	awk -v version="$version" '
		/<!-- if [a-z]+ -->/ { skip = ($0 !~ "<!-- if " version " -->"); next }
		/<!-- end -->/ { skip = 0; next }
		!skip
	' template.html > "$dir/index.html"
	echo "Output written to memo/$dir/index.html"
done
