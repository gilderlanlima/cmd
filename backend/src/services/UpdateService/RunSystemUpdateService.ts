import { spawn } from "child_process";
import fs from "fs";
import AppError from "../../errors/AppError";
import {
  REPO_ROOT,
  LOG_DIR,
  LOG_FILE,
  STATUS_FILE,
  UPDATE_SCRIPT,
  REQUEST_FILE,
  DOCKER_MODE
} from "../../config/systemUpdate";
import { listReleaseTags } from "./CheckForUpdatesService";

const TAG_FORMAT = /^v\d+\.\d+\.\d+$/;

interface UpdateStatus {
  running: boolean;
  tag?: string | null;
  waiting?: boolean;
  startedAt: string | null;
  finishedAt: string | null;
  exitCode: number | null;
}

const ensureLogDir = (): void => {
  if (!fs.existsSync(LOG_DIR)) {
    fs.mkdirSync(LOG_DIR, { recursive: true });
  }
};

export const getUpdateStatus = (): UpdateStatus => {
  ensureLogDir();
  if (!fs.existsSync(STATUS_FILE)) {
    return {
      running: false,
      startedAt: null,
      finishedAt: null,
      exitCode: null
    };
  }
  const status: UpdateStatus = JSON.parse(fs.readFileSync(STATUS_FILE, "utf-8"));
  // Pedido gravado e ainda nao pego pelo script do servidor.
  status.waiting = status.running && fs.existsSync(REQUEST_FILE);
  // shortcut: atualizacao "rodando" ha mais de 40 min e tratada como travada para nao bloquear novas tentativas.
  if (status.running && status.startedAt && Date.now() - new Date(status.startedAt).getTime() > 40 * 60 * 1000) {
    status.running = false;
    status.waiting = false;
  }
  return status;
};

export const getUpdateLog = (maxLines = 300): string => {
  if (!fs.existsSync(LOG_FILE)) return "";
  const content = fs.readFileSync(LOG_FILE, "utf-8");
  return content.split("\n").slice(-maxLines).join("\n");
};

export const runSystemUpdate = async (
  targetTag: string
): Promise<{ started: boolean }> => {
  ensureLogDir();

  const status = getUpdateStatus();
  if (status.running) {
    throw new AppError("Já existe uma atualização em andamento", 409);
  }

  if (!TAG_FORMAT.test(targetTag || "")) {
    throw new AppError("Versão de destino inválida", 400);
  }

  // Confere contra as tags reais do repositório antes de repassar ao script
  // (que roda com privilégios de deploy) — evita apontar para uma tag
  // inexistente ou manipulada.
  const knownTags = await listReleaseTags();
  if (!knownTags.includes(targetTag)) {
    throw new AppError("Versão de destino não encontrada", 400);
  }

  if (DOCKER_MODE) {
    // O container nao atualiza a si mesmo: deixa o pedido numa pasta que o servidor
    // observa (systemd) e o script do servidor faz o build e reinicia os containers.
    fs.writeFileSync(LOG_FILE, "");
    fs.writeFileSync(
      STATUS_FILE,
      JSON.stringify({
        running: true,
        tag: targetTag,
        startedAt: new Date().toISOString(),
        finishedAt: null,
        exitCode: null
      })
    );
    fs.writeFileSync(REQUEST_FILE, `${targetTag}\n`);
    return { started: true };
  }

  if (!fs.existsSync(UPDATE_SCRIPT)) {
    throw new AppError(
      `Script de atualização não encontrado em ${UPDATE_SCRIPT}`,
      500
    );
  }

  fs.writeFileSync(LOG_FILE, "");

  const child = spawn(
    "bash",
    [UPDATE_SCRIPT, LOG_FILE, STATUS_FILE, targetTag],
    {
      cwd: REPO_ROOT,
      detached: true,
      stdio: "ignore",
      env: process.env
    }
  );
  child.unref();

  return { started: true };
};
