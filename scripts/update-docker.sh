#!/usr/bin/env bash
# Roda no SERVIDOR (via systemd, ver scripts/systemd/). Atualiza ou reverte o CRM
# instalado com Docker Compose para a tag pedida pela tela Configuracoes > Atualizacoes.
# O backend (container) so grava a tag em update/request; este script faz o resto.
set -o pipefail

DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
UPD="$DIR/update"
REQ="$UPD/request"
LOG="$UPD/latest.log"
STATUS="$UPD/status.json"

[ -f "$REQ" ] || exit 0
TAG="$(tr -d '[:space:]' < "$REQ")"
rm -f "$REQ"
cd "$DIR" || exit 1

if [[ ! "$TAG" =~ ^v[0-9]+\.[0-9]+\.[0-9]+$ ]]; then
  echo "ERRO: tag invalida: '$TAG'" >> "$LOG"
  printf '{"running":false,"startedAt":null,"finishedAt":"%s","exitCode":1}\n' "$(date -Iseconds)" > "$STATUS"
  exit 1
fi

STARTED="$(date -Iseconds)"
printf '{"running":true,"tag":"%s","startedAt":"%s","finishedAt":null,"exitCode":null}\n' "$TAG" "$STARTED" > "$STATUS"
: > "$LOG"

{
  echo "=== $(date -Iseconds) - atualizando para $TAG ==="
  git fetch origin --tags --force --quiet &&
  git checkout --force "$TAG" &&
  echo "--- build das imagens ---" &&
  docker compose build cmd-backend cmd-frontend &&
  echo "--- migracoes do banco ---" &&
  docker compose run --rm cmd-backend npx sequelize db:migrate &&
  echo "--- reiniciando containers ---" &&
  docker compose up -d cmd-backend cmd-frontend
} >> "$LOG" 2>&1
CODE=$?

echo "=== $(date -Iseconds) - finalizado com codigo $CODE ===" >> "$LOG"
printf '{"running":false,"tag":"%s","startedAt":"%s","finishedAt":"%s","exitCode":%s}\n' "$TAG" "$STARTED" "$(date -Iseconds)" "$CODE" > "$STATUS"
exit "$CODE"
