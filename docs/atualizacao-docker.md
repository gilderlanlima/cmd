# Atualizacao pela tela (instalacao com Docker)

A tela Configuracoes > Atualizacoes mostra as versoes publicadas como release no
GitHub (tags `vX.Y.Z`). Para aparecer uma versao nova, publique a release.

## Instalacao unica no servidor

1. Torne `/opt/cmd` um clone do repositorio:
   `git init && git remote add origin https://github.com/gilderlanlima/cmd.git && git fetch --tags && git checkout -f <tag>`
   (o `docker-compose.yml` e os `.env` ficam fora do git).
2. No servico `cmd-backend` do `docker-compose.yml`, adicione o volume
   `./update:/update` e, em `backend/.env`, `SYSTEM_UPDATE_MODE=docker` e
   `SYSTEM_UPDATE_DIR=/update`.
3. `mkdir -p /opt/cmd/update`, copie `scripts/systemd/cmd-update.*` para
   `/etc/systemd/system/` e rode `systemctl enable --now cmd-update.path`.

## Como funciona

O botao "Atualizar agora" grava a tag em `update/request`; o systemd dispara
`scripts/update-docker.sh`, que faz checkout da tag, build das imagens, migracoes
e reinicia `cmd-backend` e `cmd-frontend`. O log aparece na propria tela.
