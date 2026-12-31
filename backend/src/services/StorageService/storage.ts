import fs from "fs";
import path from "path";
import uploadConfig from "../../config/upload";
import AppError from "../../errors/AppError";
import Message from "../../models/Message";

export interface StoredFile {
  path: string;
  name: string;
  folder: string;
  kind: "imagem" | "video" | "audio" | "documento";
  size: number;
  modifiedAt: Date;
}

const KINDS: [StoredFile["kind"], string[]][] = [
  ["imagem", [".jpg", ".jpeg", ".png", ".gif", ".webp", ".bmp", ".svg", ".heic"]],
  ["video", [".mp4", ".mov", ".avi", ".mkv", ".webm", ".3gp"]],
  ["audio", [".mp3", ".ogg", ".oga", ".opus", ".m4a", ".aac", ".wav", ".mpeg", ".amr"]]
];

export const companyFolder = (companyId: number): string =>
  path.resolve(uploadConfig.directory, `company${Number(companyId)}`);

const kindOf = (name: string): StoredFile["kind"] =>
  KINDS.find(([, extensions]) => extensions.includes(path.extname(name).toLowerCase()))?.[0] || "documento";

// Listar a pasta inteira custa caro: o resultado vale por um minuto, ou até alguém apagar.
const cache = new Map<number, { at: number; files: StoredFile[] }>();

export const forgetStorageCache = (companyId: number): void => {
  cache.delete(Number(companyId));
};

export const listFiles = async (companyId: number): Promise<StoredFile[]> => {
  const cached = cache.get(Number(companyId));
  if (cached && Date.now() - cached.at < 60000) return cached.files;

  const base = companyFolder(companyId);
  const files: StoredFile[] = [];

  const walk = async (folder: string): Promise<void> => {
    const entries = await fs.promises.readdir(folder, { withFileTypes: true }).catch(() => []);
    for (const entry of entries) {
      const full = path.join(folder, entry.name);
      // Links simbólicos ficam de fora: podem apontar para fora da pasta da empresa.
      if (entry.isDirectory()) {
        await walk(full);
      } else if (entry.isFile()) {
        const info = await fs.promises.stat(full).catch(() => null);
        if (!info) continue;
        const relative = path.relative(base, full).split(path.sep).join("/");
        files.push({
          path: relative,
          name: entry.name,
          folder: relative.includes("/") ? relative.split("/")[0] : "",
          kind: kindOf(entry.name),
          size: info.size,
          modifiedAt: info.mtime
        });
      }
    }
  };

  await walk(base);
  cache.set(Number(companyId), { at: Date.now(), files });
  return files;
};

/** Caminho no disco de um arquivo da empresa; recusa qualquer coisa que saia da pasta dela. */
export const resolveFile = async (companyId: number, relative: string): Promise<string> => {
  const base = companyFolder(companyId);
  const full = path.resolve(base, String(relative));
  if (!full.startsWith(base + path.sep)) throw new AppError("ERR_NO_PERMISSION", 403);

  const info = await fs.promises.lstat(full).catch(() => null);
  if (!info || !info.isFile()) throw new AppError("ERR_FILE_NOT_FOUND", 404);

  const real = await fs.promises.realpath(full);
  if (!real.startsWith((await fs.promises.realpath(base)) + path.sep)) throw new AppError("ERR_NO_PERMISSION", 403);

  return full;
};

export const deleteFiles = async (companyId: number, paths: string[]): Promise<number> => {
  let deleted = 0;

  for (const relative of paths) {
    const full = await resolveFile(companyId, relative).catch(() => null);
    if (!full) continue;
    await fs.promises.unlink(full);
    deleted += 1;

    // A conversa continua, com o aviso no lugar do arquivo.
    const messages = await Message.findAll({
      where: { companyId, mediaUrl: relative } as any
    });
    for (const message of messages) {
      const text = message.getDataValue("body") || "";
      await message.update({
        mediaUrl: null,
        mediaType: "conversation",
        body: `${text}\n🗑️ Arquivo apagado para liberar espaço`.trim()
      } as any);
    }
  }

  forgetStorageCache(companyId);
  return deleted;
};
