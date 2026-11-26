#!/usr/bin/env bash
# Linux/macOS equivalent of run-dev.ps1.
#
# Usage:
#   ./run-dev.sh                      Start the full dev stack
#   ./run-dev.sh --stop               Stop the dev stack (Docker volumes are kept)
#   ./run-dev.sh --skip-install       Skip pip/npm install
#   ./run-dev.sh --skip-seed          Fail instead of seeding FHIR demo data
#   ./run-dev.sh --skip-flow-check    Skip the end-to-end chat check
#   ./run-dev.sh --java-home <dir>    Use a specific JDK 21

set -euo pipefail

STOP=0
SKIP_INSTALL=0
SKIP_SEED=0
SKIP_FLOW_CHECK=0
JAVA_HOME_OVERRIDE=""

while [[ $# -gt 0 ]]; do
    case "$1" in
        --stop) STOP=1 ;;
        --skip-install) SKIP_INSTALL=1 ;;
        --skip-seed) SKIP_SEED=1 ;;
        --skip-flow-check) SKIP_FLOW_CHECK=1 ;;
        --java-home) JAVA_HOME_OVERRIDE="${2:?--java-home needs a path}"; shift ;;
        -h|--help) sed -n '2,11p' "$0" | sed 's/^# \{0,1\}//'; exit 0 ;;
        *) echo "Unknown option: $1" >&2; exit 1 ;;
    esac
    shift
done

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
RUN_DIR="$ROOT_DIR/.run"
LOG_DIR="$ROOT_DIR/logs"
HAPI_COMPOSE="$ROOT_DIR/infra/hapi-fhir/docker-compose.yml"
APP_POSTGRES_COMPOSE="$ROOT_DIR/infra/app-postgres/docker-compose.yml"
REDIS_COMPOSE="$ROOT_DIR/infra/redis/docker-compose.yml"
QDRANT_COMPOSE="$ROOT_DIR/infra/qdrant/docker-compose.yml"
LITELLM_COMPOSE="$ROOT_DIR/infra/litellm/docker-compose.yml"
LITELLM_ENV="$ROOT_DIR/infra/litellm/.env"
FRONTEND_DIR="$ROOT_DIR/frontend"
CHATBOT_DIR="$ROOT_DIR/chatbot-service"
SPRING_DIR="$ROOT_DIR/backend"
VENV_DIR="$ROOT_DIR/.venv"

mkdir -p "$RUN_DIR" "$LOG_DIR"

if [[ -t 1 ]]; then
    C_STEP=$'\e[36m'; C_WARN=$'\e[33m'; C_ERR=$'\e[31m'; C_OFF=$'\e[0m'
else
    C_STEP=""; C_WARN=""; C_ERR=""; C_OFF=""
fi

step() { printf '\n%s==> %s%s\n' "$C_STEP" "$1" "$C_OFF"; }
warn() { printf '%sWARNING: %s%s\n' "$C_WARN" "$1" "$C_OFF" >&2; }
die()  { printf '%sERROR: %s%s\n' "$C_ERR" "$1" "$C_OFF" >&2; exit 1; }

require_command() {
    command -v "$1" >/dev/null 2>&1 || die "Missing required command: $1"
}

port_pids() {
    # PIDs listening on a TCP port (empty if none).
    if command -v lsof >/dev/null 2>&1; then
        lsof -t -iTCP:"$1" -sTCP:LISTEN 2>/dev/null | sort -u || true
    else
        ss -ltnpH "sport = :$1" 2>/dev/null | grep -o 'pid=[0-9]*' | cut -d= -f2 | sort -u || true
    fi
}

is_listening() {
    ss -ltnH "sport = :$1" 2>/dev/null | grep -q .
}

wait_http() {
    local url="$1" retries="${2:-60}" delay="${3:-2}" code
    for ((attempt = 1; attempt <= retries; attempt++)); do
        code="$(curl -s -o /dev/null -w '%{http_code}' --max-time 5 "$url" || true)"
        if [[ "$code" =~ ^[0-9]+$ ]] && (( code >= 200 && code < 500 )); then
            return 0
        fi
        sleep "$delay"
    done
    die "Timed out waiting for $url (last HTTP code: ${code:-none})"
}

start_managed_process() {
    # start_managed_process <name> <workdir> <port> <command...>
    local name="$1" workdir="$2" port="$3"
    shift 3

    if is_listening "$port"; then
        echo "$name already appears to be running on port $port. Keeping existing process."
        return 0
    fi

    local stdout="$LOG_DIR/$name.out.log"
    local stderr="$LOG_DIR/$name.err.log"
    local pid_file="$RUN_DIR/$name.pid"
    rm -f "$stdout" "$stderr"

    # setsid puts the process in its own process group so --stop can kill the whole tree.
    (cd "$workdir" && exec setsid "$@" >"$stdout" 2>"$stderr" </dev/null) &
    local pid=$!
    echo "$pid" >"$pid_file"
    echo "Started $name with PID $pid. Logs: $stdout, $stderr"
}

kill_tree() {
    local pid="$1"
    kill -TERM -- "-$pid" 2>/dev/null || kill -TERM "$pid" 2>/dev/null || true
    for _ in {1..20}; do
        kill -0 "$pid" 2>/dev/null || return 0
        sleep 0.5
    done
    kill -KILL -- "-$pid" 2>/dev/null || kill -KILL "$pid" 2>/dev/null || true
}

stop_managed_process() {
    local name="$1" port="${2:-0}"
    local pid_file="$RUN_DIR/$name.pid"

    if [[ -f "$pid_file" ]]; then
        local pid
        pid="$(head -n1 "$pid_file")"
        if [[ -n "$pid" ]] && kill -0 "$pid" 2>/dev/null; then
            kill_tree "$pid"
            echo "Stopped $name process tree (PID $pid)."
        fi
        rm -f "$pid_file"
    fi

    if (( port > 0 )); then
        local orphan
        for orphan in $(port_pids "$port"); do
            kill_tree "$orphan"
            echo "Stopped orphaned process on port $port (PID $orphan)."
        done
    fi
}

resolve_python() {
    if [[ -x "$VENV_DIR/bin/python" ]]; then
        echo "$VENV_DIR/bin/python"
        return 0
    fi
    local sys_python
    sys_python="$(command -v python3 || command -v python || true)"
    [[ -n "$sys_python" ]] || die "Python 3 not found. Install python3 and python3-venv."
    # System Python on most distros is externally managed (PEP 668), so use a venv.
    echo "Creating virtualenv at $VENV_DIR" >&2
    "$sys_python" -m venv "$VENV_DIR" >&2 || die "Could not create venv. Install python3-venv (e.g. sudo apt install python3-venv)."
    echo "$VENV_DIR/bin/python"
}

compose_down() {
    docker compose -f "$1" down || warn "docker compose down failed for $1"
}

if (( STOP )); then
    step "Stopping dev services"
    stop_managed_process "frontend" 5174
    stop_managed_process "spring-backend" 8081
    stop_managed_process "chatbot-service" 8000
    compose_down "$HAPI_COMPOSE"
    compose_down "$APP_POSTGRES_COMPOSE"
    compose_down "$REDIS_COMPOSE"
    compose_down "$QDRANT_COMPOSE"
    [[ -f "$LITELLM_COMPOSE" ]] && compose_down "$LITELLM_COMPOSE"
    echo "Stopped dev stack. Docker volumes were preserved."
    exit 0
fi

step "Checking required commands"
require_command docker
require_command curl
require_command ss
require_command setsid
require_command java
require_command npm
PYTHON="$(resolve_python)"
echo "Using Python: $PYTHON"

step "Starting Docker infrastructure"
docker compose -f "$HAPI_COMPOSE" up -d
docker compose -f "$APP_POSTGRES_COMPOSE" up -d
docker compose -f "$REDIS_COMPOSE" up -d
docker compose -f "$QDRANT_COMPOSE" up -d
if [[ -f "$LITELLM_ENV" ]]; then
    step "Starting LiteLLM gateway"
    docker compose -f "$LITELLM_COMPOSE" --env-file "$LITELLM_ENV" up -d
else
    warn "infra/litellm/.env not found; skipping LiteLLM gateway. Copy infra/litellm/.env.example to .env and set your API keys to enable it."
fi

if (( ! SKIP_INSTALL )); then
    step "Installing chatbot-service Python dependencies"
    "$PYTHON" -m pip install -r "$CHATBOT_DIR/requirements.txt"

    step "Installing frontend dependencies"
    (cd "$FRONTEND_DIR" && npm install)
fi

step "Waiting for HAPI FHIR"
"$PYTHON" "$ROOT_DIR/infra/hapi-fhir/scripts/wait_for_hapi.py"

step "Checking FHIR demo data"
if ! "$PYTHON" "$ROOT_DIR/infra/hapi-fhir/scripts/check_connection.py"; then
    (( SKIP_SEED )) && die "FHIR demo data check failed and --skip-seed was provided."
    step "Seeding FHIR demo data because check failed"
    "$PYTHON" "$ROOT_DIR/infra/hapi-fhir/scripts/seed_fhir_data.py"
    "$PYTHON" "$ROOT_DIR/infra/hapi-fhir/scripts/check_connection.py"
fi

step "Configuring Java"
if [[ -n "$JAVA_HOME_OVERRIDE" ]]; then
    if [[ -d "$JAVA_HOME_OVERRIDE" ]]; then
        export JAVA_HOME="$JAVA_HOME_OVERRIDE"
        export PATH="$JAVA_HOME/bin:$PATH"
    else
        warn "Configured --java-home was not found: $JAVA_HOME_OVERRIDE. Using current java on PATH."
    fi
fi
java -version

if [[ -f "$LITELLM_ENV" ]]; then
    step "Waiting for LiteLLM gateway"
    wait_http "http://localhost:4000/health/liveliness" 30 2
fi

step "Starting chatbot-service"
start_managed_process "chatbot-service" "$CHATBOT_DIR" 8000 \
    "$PYTHON" -m uvicorn app.main:app --host 127.0.0.1 --port 8000
wait_http "http://localhost:8000/health" 60 2

step "Starting spring-backend"
start_managed_process "spring-backend" "$SPRING_DIR" 8081 \
    bash ./mvnw clean spring-boot:run -Dmaven.clean.failOnError=false
wait_http "http://localhost:8081/api/v1/actuator/health" 90 2

step "Starting frontend"
start_managed_process "frontend" "$FRONTEND_DIR" 5174 npm run dev
wait_http "http://localhost:5174" 30 2

if (( ! SKIP_FLOW_CHECK )); then
    step "Checking full chat flow through Spring"
    "$PYTHON" - <<'PY'
import json
import sys
import urllib.error
import urllib.request

BASE = "http://localhost:8081/api/v1"


def post(path, payload, token=None):
    req = urllib.request.Request(
        BASE + path,
        data=json.dumps(payload, ensure_ascii=False).encode("utf-8"),
        headers={"Content-Type": "application/json; charset=utf-8"},
        method="POST",
    )
    if token:
        req.add_header("Authorization", f"Bearer {token}")
    try:
        with urllib.request.urlopen(req, timeout=120) as resp:
            return resp.status, resp.read().decode("utf-8")
    except urllib.error.HTTPError as exc:
        return exc.code, exc.read().decode("utf-8", errors="replace")


status, text = post("/auth/login", {"usernameOrEmail": "doctor_demo", "password": "DoctorDemo123!"})
if status >= 400:
    sys.exit(f"Full chat flow login failed with HTTP {status}: {text}")
token = (json.loads(text).get("result") or {}).get("accessToken")
if not token:
    sys.exit(f"Full chat flow login returned an invalid API envelope: {text}")

status, text = post(
    "/chat",
    {"message": "Benh nhan BN2026-00001 dang dung thuoc gi?", "patientId": "BN2026-00001"},
    token,
)
if status >= 400:
    sys.exit(f"Full chat flow check failed with HTTP {status}: {text}")
body = json.loads(text)
result = body.get("result")
if body.get("code") != 1000 or not result:
    sys.exit(f"Full chat flow returned an invalid API envelope: {text}")

print(f"Intent: {result.get('intent')}")
print(f"Tool: {result.get('toolName')}")
print(f"Answer: {result.get('answer')}")
PY
fi

step "Dev stack is ready"
echo "HAPI FHIR:        http://localhost:8080/fhir"
[[ -f "$LITELLM_ENV" ]] && echo "LiteLLM gateway: http://localhost:4000"
echo "chatbot-service: http://localhost:8000"
echo "spring-backend:  http://localhost:8081"
echo "frontend:        http://localhost:5174"
echo "HAPI DB:         localhost:5434 / hapi / admin / admin"
echo "App DB:          localhost:5433 / medical_chatbot_app / app_user / app_password"
echo "Logs directory:  $LOG_DIR"
echo ""
echo "Stop with:"
echo "./run-dev.sh --stop"
