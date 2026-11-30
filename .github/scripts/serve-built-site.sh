#!/usr/bin/env bash
# Start the already-built Node server and wait until it answers.
# Does not deploy. Listens on loopback only.
set -euo pipefail
cd "$(dirname "$0")/../../headless/astro-poc"
export HOST="${HOST:-127.0.0.1}"
export PORT="${PORT:-4321}"
# A CI job's own temp folder when there is one, so two jobs on one machine
# never share the log and pid files.
state_dir="${RUNNER_TEMP:-/tmp}"
if [[ ! -f ./dist/server/entry.mjs ]]; then
  echo "Missing dist/server/entry.mjs. Build the site before serving it."
  exit 1
fi
node ./dist/server/entry.mjs > "${state_dir}/astro-server.log" 2>&1 &
server_pid=$!
echo "$server_pid" > "${state_dir}/astro-server.pid"

# An answer counts only while the server started here is running. If the port
# already belongs to another process, this server exits and the answer would
# come from a different build.
server_is_running() { kill -0 "$server_pid" 2>/dev/null; }
fail_with_log() {
  echo "$1"
  tail -n 50 "${state_dir}/astro-server.log" || true
  exit 1
}

for _ in $(seq 1 60); do
  server_is_running || fail_with_log "The server exited before answering. Is ${HOST}:${PORT} already in use?"
  code="$(curl -s -o /dev/null -w '%{http_code}' --max-time 5 "http://${HOST}:${PORT}/" || true)"
  if [[ -n "$code" && "$code" != "000" ]]; then
    # A server that lost the port needs a moment to exit; look once more.
    sleep 2
    server_is_running || fail_with_log "Something else answered on ${HOST}:${PORT}; the server started here exited."
    echo "Built site responded HTTP ${code} on ${HOST}:${PORT}"
    exit 0
  fi
  sleep 1
done
fail_with_log "Built site did not respond on ${HOST}:${PORT}"
