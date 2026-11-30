import fs from "fs";
import path from "path";
import axios from "axios";
import logger from "../utils/logger";

const NO_PICTURE = "nopicture";
const RETRY_AFTER_MS = 6 * 60 * 60 * 1000;
const lastAttempts = new Map<number, number>();

export const isRealPictureUrl = (url?: string | null): boolean =>
  !!url && !url.includes(NO_PICTURE);

// "stored" é o nome do arquivo gravado no banco (getDataValue), não a URL do getter.
export const hasSavedPicture = (folder: string, stored?: string | null): boolean =>
  !!stored &&
  !stored.includes(NO_PICTURE) &&
  fs.existsSync(path.join(folder, path.basename(stored)));

// Sem foto salva, consulta o WhatsApp no máximo uma vez a cada 6h por contato.
// shortcut: o controle fica em memória e zera quando o backend reinicia.
export const canRetryPicture = (contactId: number, now = Date.now()): boolean => {
  const last = lastAttempts.get(contactId);
  if (last !== undefined && now - last < RETRY_AFTER_MS) return false;
  lastAttempts.set(contactId, now);
  return true;
};

export const downloadPicture = async (url: string, folder: string, contactId: number): Promise<string> => {
  const response = await axios.get(url, { responseType: "arraybuffer", timeout: 15000 });
  const filename = `${contactId}.jpeg`;
  fs.mkdirSync(folder, { recursive: true });
  fs.writeFileSync(path.join(folder, filename), response.data as Buffer);
  return filename;
};

// Busca a foto do contato ou grupo quando ainda não há arquivo salvo. Nunca lança erro.
export const ensureContactPicture = async (contact: any, wbot: any): Promise<void> => {
  try {
    if (!contact || !wbot || (contact.channel && contact.channel !== "whatsapp")) return;

    const folder = path.resolve(__dirname, "..", "..", "public", `company${contact.companyId}`, "contacts");
    if (hasSavedPicture(folder, contact.getDataValue("urlPicture")) || !canRetryPicture(contact.id)) return;

    const jid = contact.remoteJid || `${contact.number}@${contact.isGroup ? "g.us" : "s.whatsapp.net"}`;
    const url = await wbot.profilePictureUrl(jid, "image", 10000);
    if (!isRealPictureUrl(url)) return;

    const filename = await downloadPicture(url, folder, contact.id);
    await contact.update({ profilePicUrl: url, urlPicture: filename, pictureUpdated: true });
  } catch (e) {
    logger.warn(`[CONTACT-PICTURE] Sem foto para o contato ${contact?.id}: ${e?.message}`);
  }
};
