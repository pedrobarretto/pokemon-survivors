#!/usr/bin/env bash
# Run in the disposable PR job with the root packages installed. Only a positive
# match skips the matrix. Missing history, build failures and unknown inputs run it.
set -euo pipefail

base=${1:?expected the PR base commit}
[[ $(git rev-parse HEAD^1) == "$base" ]] || exit 0

# Only compare sources when tooling, dependencies and build settings are identical.
# --no-renames counts both sides of moves across these boundaries.
git diff --quiet --no-renames "$base" HEAD -- . ':!src' ':!public' ':!docs' ':!*.md' ':!server' ':!relay' ':!worker' || exit 0

# Both builds resolve the same installed packages from the parent directory.
# Keep the checkout intact and use the exact bundler options the engines use.
tmp=$(mktemp -d .compare-XXXXXX)
trap 'rm -rf "$tmp"' EXIT
for rev in "$base" HEAD; do
  mkdir "$tmp/$rev"
  git archive "$rev" src tsconfig.json package.json scripts/determinism.mjs | tar -x -C "$tmp/$rev"
  (cd "$tmp/$rev" && node scripts/determinism.mjs bundle)
done

out=node_modules/.cache/determinism
if [[ -s "$tmp/HEAD/$out/harness.js" ]] && diff -qr "$tmp/$base/$out" "$tmp/HEAD/$out"; then
  echo 'The deterministic runs and the JS for every engine are unchanged.'
  echo 'unchanged=true' >> "$GITHUB_OUTPUT"
fi
