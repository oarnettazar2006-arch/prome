#!/bin/bash
# Prome on the Mac, in one command. Ctrl+C stops everything it started.
#   mac/demarrer.sh                   models and ngrok tunnel: the public site computes on this Mac
#   mac/demarrer.sh --sans-internet   models, site and local network: nothing goes through the Internet
#   mac/demarrer.sh --copier-secret   puts the shared secret in the clipboard, to paste it in Vercel
# Written for the bash 3.2 of macOS.
set -uo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
PY="$ROOT/mac/.venv/bin/python"
ENV_FILE="${PROME_ENV_FILE:-$ROOT/frontend/.env.local}"
LOGS="$ROOT/.kaoly-tmp/mac"
CERT="$ROOT/mac/certificat"
PORT="${PROME_MAC_PORT:-8420}"
SITE_PORT="${PROME_SITE_PORT:-3000}"
LAN_PORT="${PROME_LAN_PORT:-3443}"
LOCAL="http://127.0.0.1:$PORT"
CHECK_SECONDS=5
TUNNEL_EVERY=6 # one check through the tunnel every 6 local ones: the free plan counts requests
SERVICE="" DOOR="" SITE="" URL=""

say_ok() { printf '  \033[32m✔\033[0m %s\n' "$1"; }
stop_with() { printf '\n  \033[31m✖ %s\033[0m\n\n' "$1"; exit 1; }

# ---------- the secret: never shown, never in the arguments of a program ----------

saved() { sed -n "s/^$1=//p" "$ENV_FILE" 2>/dev/null | tail -1 | tr -d "\"'\r"; }

save() {
  local beside
  beside="$(umask 077 && mktemp)"
  { grep -v "^$1=" "$ENV_FILE" 2>/dev/null; printf '%s=%s\n' "$1" "$2"; } > "$beside"
  (umask 077 && cat "$beside" > "$ENV_FILE")
  rm -f "$beside"
}

load_secret() {
  PROME_MAC_SECRET="${PROME_MAC_SECRET:-$(saved PROME_MAC_SECRET)}"
  if [ "${#PROME_MAC_SECRET}" -lt 32 ]; then
    PROME_MAC_SECRET="$(openssl rand -hex 32)"
    save PROME_MAC_SECRET "$PROME_MAC_SECRET"
    say_ok "Secret créé et rangé dans ${ENV_FILE#"$ROOT"/}. À copier dans Vercel : mac/demarrer.sh --copier-secret"
  fi
  [ -n "$(saved PROME_MAC_URL)" ] || save PROME_MAC_URL "http://127.0.0.1:8420"
  export PROME_MAC_SECRET
}

# Asks the service, with the secret sent through the standard input of curl.
health() { printf 'header = "x-prome-secret: %s"\n' "$PROME_MAC_SECRET" | curl -s --max-time 4 -K - "$1/sante" 2>/dev/null; }
status_without_secret() { curl -s -o /dev/null --max-time 6 -w '%{http_code}' "$1"; }

# ---------- big letters ----------

show() { # colour, word, then the lines under it
  local colour="$1" word="$2"
  shift 2
  printf '\033[2J\033[H\n\033[1;%sm' "$colour"
  case "$word" in
    PRET) cat <<'EOF'
   ███████   ███████   ███████  ████████
   ██    ██  ██    ██  ██          ██
   ███████   ███████   █████       ██
   ██        ██   ██   ██          ██
   ██        ██    ██  ███████     ██
EOF
      ;;
    PANNE) cat <<'EOF'
   ███████    █████   ███    ██  ███    ██  ███████
   ██    ██  ██   ██  ████   ██  ████   ██  ██
   ███████   ███████  ██ ██  ██  ██ ██  ██  █████
   ██        ██   ██  ██  ██ ██  ██  ██ ██  ██
   ██        ██   ██  ██   ████  ██   ████  ███████
EOF
      ;;
    ARRET) cat <<'EOF'
    █████   ███████   ███████   ███████  ████████
   ██   ██  ██    ██  ██    ██  ██          ██
   ███████  ███████   ███████   █████       ██
   ██   ██  ██   ██   ██   ██   ██          ██
   ██   ██  ██    ██  ██    ██  ███████     ██
EOF
      ;;
  esac
  printf '\033[0m\n'
  for line in "$@"; do printf '   %s\n' "$line"; done
}

# ---------- start and stop ----------

running() { [ -n "$1" ] && kill -0 "$1" 2>/dev/null; }

stop_all() {
  trap - EXIT INT TERM HUP
  for program in "$DOOR" "$SITE" "$SERVICE"; do running "$program" && kill -TERM "$program"; done
  for program in "$DOOR" "$SITE" "$SERVICE"; do [ -n "$program" ] && wait "$program" 2>/dev/null; done
  [ -n "$SERVICE" ] && show 33 ARRET "Tout est arrêté. Plus rien n'est ouvert vers l'extérieur." \
    "Le site en ligne continue sans le Mac." ""
}

free_port() { lsof -nP -iTCP:"$1" -sTCP:LISTEN > /dev/null && stop_with "Le port $1 est déjà pris. Prome tourne peut-être dans une autre fenêtre."; }

wait_for() { # seconds, program, command...
  local limit="$1" program="$2"
  shift 2
  while [ "$limit" -gt 0 ]; do
    "$@" && return 0
    running "$program" || return 1
    sleep 1
    limit=$((limit - 1))
  done
  return 1
}

is_ready() { case "$(health "$1")" in *'"ok":true'*) return 0 ;; *) return 1 ;; esac; }

start_models() {
  [ -x "$PY" ] || stop_with "Python n'est pas installé : voir « Installer » dans mac/README.md."
  free_port "$PORT"
  if ! curl -s -o /dev/null --max-time 2 http://127.0.0.1:11434/api/tags; then
    open -ga Ollama 2>/dev/null
    for _ in 1 2 3 4 5 6 7 8 9 10 11 12 13 14 15; do
      curl -s -o /dev/null --max-time 1 http://127.0.0.1:11434/api/tags && break
      sleep 1
    done
  fi
  local models
  models="$(curl -s --max-time 2 http://127.0.0.1:11434/api/tags)"
  for model in ministral-3:3b bge-m3; do
    case "$models" in *"$model"*) ;; *) stop_with "Le modèle $model manque dans Ollama, ou Ollama est fermé." ;; esac
  done
  PROME_MAC_PORT="$PORT" "$PY" "$ROOT/mac/app.py" > "$LOGS/service.log" 2>&1 &
  SERVICE=$!
  echo "  … chargement des modèles"
  # The service answers only once Whisper, Ministral and bge-m3 have all run once.
  wait_for 180 "$SERVICE" is_ready "$LOCAL" || stop_with "Le service n'a pas démarré. Journal : .kaoly-tmp/mac/service.log"
  say_ok "Modèles chargés : Whisper, Ministral, bge-m3"
  case "$(health "$LOCAL")" in *'"index":true'*) say_ok "Mémoire des cas semblables ouverte" ;; *) echo "  ! Pas d'index : lance mac/build_index.py" ;; esac
}

tunnel_url() { URL="$(sed -n 's/.*"msg":"started tunnel".*"url":"\(https:[^"]*\)".*/\1/p' "$LOGS/ngrok.log" | tail -1)"; [ -n "$URL" ]; }

start_tunnel() {
  command -v ngrok > /dev/null || stop_with "ngrok n'est pas installé."
  # One door: this port and nothing else. --inspect=false: ngrok keeps no copy of the calls on this Mac.
  if [ -n "${PROME_NGROK_URL:-}" ]; then set -- --url "$PROME_NGROK_URL"; else set --; fi
  ngrok http "127.0.0.1:$PORT" --inspect=false --log=stdout --log-format=json "$@" > "$LOGS/ngrok.log" 2>&1 &
  DOOR=$!
  wait_for 20 "$DOOR" tunnel_url || stop_with "Le tunnel ne s'ouvre pas. Journal : .kaoly-tmp/mac/ngrok.log"
  wait_for 15 "$DOOR" is_ready "$URL" || stop_with "Le tunnel est ouvert, mais le service ne répond pas à travers lui."
  [ "$(status_without_secret "$URL/sante")" = 401 ] || stop_with "Le tunnel répond sans le secret : arrêt."
  say_ok "Tunnel ouvert, fermé à qui n'a pas le secret"
}

local_addresses() { ifconfig | awk '/inet / && $2 !~ /^(127|169\.254)\./ {print $2}'; }

start_site() {
  [ -f "$ROOT/frontend/.next/BUILD_ID" ] || stop_with "Le site n'est pas construit : npm --prefix frontend run build"
  free_port "$SITE_PORT"
  free_port "$LAN_PORT"
  if [ ! -f "$CERT/cle.pem" ]; then
    mkdir -p "$CERT"
    (umask 077 && openssl req -x509 -newkey rsa:2048 -nodes -days 30 -subj "/CN=Prome" \
      -addext "subjectAltName=DNS:prome.local" -keyout "$CERT/cle.pem" -out "$CERT/certificat.pem" 2> /dev/null) ||
      stop_with "Le certificat n'a pas pu être créé."
  fi
  # No Anthropic key here: in this mode, no call ever leaves the room.
  (cd "$ROOT/frontend" && PROME_MAC_URL="$LOCAL" ANTHROPIC_API_KEY="" exec node node_modules/next/dist/bin/next start -H 127.0.0.1 -p "$SITE_PORT") \
    > "$LOGS/site.log" 2>&1 &
  SITE=$!
  node "$ROOT/mac/reseau_local.mjs" "$CERT/cle.pem" "$CERT/certificat.pem" "$LAN_PORT" "$SITE_PORT" > "$LOGS/reseau.log" 2>&1 &
  DOOR=$!
  wait_for 30 "$DOOR" curl -skf -o /dev/null --max-time 2 "https://127.0.0.1:$LAN_PORT/api/health" ||
    stop_with "Le site ne démarre pas. Journaux : .kaoly-tmp/mac/"
  say_ok "Site ouvert sur le réseau local"
}

# ---------- state, kept up to date ----------

watch() {
  local turn=0 outside=yes lines
  while true; do
    if ! running "$SERVICE"; then show 31 PANNE "Les modèles se sont arrêtés. Journal : .kaoly-tmp/mac/service.log" ""; exit 1; fi
    if ! running "$DOOR"; then show 31 PANNE "L'ouverture vers l'extérieur s'est arrêtée. Journaux : .kaoly-tmp/mac/" ""; exit 1; fi
    if [ -n "$SITE" ]; then
      running "$SITE" || { show 31 PANNE "Le site s'est arrêté. Journal : .kaoly-tmp/mac/site.log" ""; exit 1; }
      lines="$(local_addresses | sed "s|.*|Depuis l'ordinateur de scène : https://&:$LAN_PORT|")"
    else
      [ $((turn % TUNNEL_EVERY)) -eq 0 ] && { if is_ready "$URL"; then outside=yes; else outside=no; fi; }
      lines="Adresse du tunnel : $URL"
    fi
    if ! is_ready "$LOCAL"; then
      show 31 PANNE "Les modèles ne répondent pas depuis $(date +%H:%M:%S)." "" "Ctrl+C, puis relance mac/demarrer.sh"
    elif [ "$outside" = no ]; then
      show 33 PANNE "Les modèles tournent, mais Internet ou le tunnel est coupé." "Le site en ligne calcule sans le Mac." "ngrok essaie de se reconnecter."
    else
      show 32 PRET "Les modèles tournent sur ce Mac. Vérifié à $(date +%H:%M:%S)." "" "$lines" "" "Laisse le capot ouvert et le chargeur branché." "Ctrl+C arrête tout."
    fi
    turn=$((turn + 1))
    sleep "$CHECK_SECONDS" &
    wait $!
  done
}

# ---------- main ----------

mode="${1:-}"
case "$mode" in
  --copier-secret)
    [ -n "$(saved PROME_MAC_SECRET)" ] || stop_with "Aucun secret encore : lance d'abord mac/demarrer.sh"
    saved PROME_MAC_SECRET | tr -d '\n' | pbcopy
    say_ok "Secret copié. Colle-le dans Vercel, variable PROME_MAC_SECRET, puis copie autre chose."
    exit 0
    ;;
  "" | --sans-internet) ;;
  *) stop_with "Option inconnue : $mode. Voir le début de mac/demarrer.sh" ;;
esac

mkdir -p "$LOGS"
trap stop_all EXIT
trap 'exit 0' INT TERM HUP
echo
echo "  Prome démarre."
load_secret
caffeinate -dims -w $$ &
start_models
if [ "$mode" = --sans-internet ]; then start_site; else start_tunnel; fi
watch
