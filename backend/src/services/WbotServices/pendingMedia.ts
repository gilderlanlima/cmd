import fs from "fs";
import path from "path";
import { downloadMediaMessage, proto } from "baileys";
import AppError from "../../errors/AppError";
import CompaniesSettings from "../../models/CompaniesSettings";
import Message from "../../models/Message";
import Ticket from "../../models/Ticket";
import { getIO } from "../../libs/socket";
import logger from "../../utils/logger";
import { companyFolder, forgetStorageCache } from "../StorageService/storage";

export const PENDING_MEDIA = "mediaPendente";

/** A empresa pediu para não baixar sozinho as imagens, vídeos e áudios de grupos? */
export const skipsGroupMedia = async (msg: any, ticket: Ticket): Promise<boolean> => {
  if (!ticket.isGroup || msg.key.fromMe) return false;
  const type = mediaContent(msg);
  if (!type || !["imageMessage", "videoMessage", "audioMessage"].includes(type.name)) return false;

  const settings = await CompaniesSettings.findOne({
    where: { companyId: ticket.companyId },
    attributes: ["downloadGroupMedia"]
  });
  return settings?.downloadGroupMedia === "disabled";
};

export const mediaContent = (msg: any): { name: string; content: any } | null => {
  const message = msg.message?.ephemeralMessage?.message || msg.message?.viewOnceMessageV2?.message || msg.message;
  const name = ["imageMessage", "videoMessage", "audioMessage"].find(key => message?.[key]);
  return name ? { name, content: message[name] } : null;
};

export const DownloadPendingMedia = async (messageId: string, companyId: number): Promise<Message> => {
  const message = await Message.findOne({ where: { id: messageId, companyId } });
  if (!message || message.mediaType !== PENDING_MEDIA) throw new AppError("ERR_NO_PENDING_MEDIA", 404);

  const original = proto.WebMessageInfo.fromObject(JSON.parse(message.dataJson));
  const media = mediaContent(original);

  let buffer: Buffer;
  try {
    buffer = (await downloadMediaMessage(original as any, "buffer", {})) as Buffer;
  } catch (error) {
    logger.warn({ error }, "Falha ao baixar mídia de grupo sob demanda");
    throw new AppError("ERR_MEDIA_NOT_AVAILABLE", 410);
  }

  const mimetype: string = media.content.mimetype || "application/octet-stream";
  const extension = mimetype.split("/")[1].split(";")[0].replace("jpeg", "jpg").replace("mpeg", "mp3");
  const filename = `${Date.now()}_${message.id}.${extension}`.replace(/[^A-Za-z0-9._-]/g, "");
  const folder = companyFolder(companyId);
  await fs.promises.mkdir(folder, { recursive: true });
  await fs.promises.writeFile(path.join(folder, filename), buffer);
  forgetStorageCache(companyId);

  await message.update({ mediaUrl: filename, mediaType: media.name.replace("Message", "") } as any);
  await message.reload({ include: ["contact", { model: Ticket, as: "ticket", include: ["contact"] }] });

  getIO()
    .of(String(companyId))
    .emit(`company-${companyId}-appMessage`, { action: "update", message });

  return message;
};
