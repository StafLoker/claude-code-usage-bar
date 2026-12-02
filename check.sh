#!/bin/sh
# Run before every commit/release: types, manifest+contract, behaviour.
set -e
cd "$(dirname "$0")"
npx -y -p typescript@5 tsc -p .
claude plugin validate . | grep -q '✔' || { claude plugin validate .; exit 1; }
claude plugin test .
