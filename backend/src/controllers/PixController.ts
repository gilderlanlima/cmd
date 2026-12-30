import { Request, Response } from "express";
import { generateWAMessageFromContent } from "baileys";

import AppError from "../errors/AppError";
import Contact from "../models/Contact";
import Setting from "../models/Setting";
import GetTicketWbot from "../helpers/GetTicketWbot";
import SetTicketMessagesAsRead from "../helpers/SetTicketMessagesAsRead";
import { buildPixContent, normalizePixKey, PixKey, PIX_TYPES } from "../helpers/PixMessage";
import ShowTicketService from "../services/TicketServices/ShowTicketService";
import { getJidOf } from "../services/WbotServices/getJidOf";
import { verifyMessage } from "../services/WbotServices/wbotMessageListener";

const SETTING_KEY = "pixKey";

const findPixKey = async (companyId: number): Promise<PixKey | null> => {
  const setting = await Setting.findOne({ where: { companyId, key: SETTING_KEY } });
  try {
    return setting?.value ? JSON.parse(setting.value) : null;
  } catch (e) {
    return null;
  }
};

export const show = async (req: Request, res: Response): Promise<Response> => {
  return res.json(await findPixKey(req.user.companyId));
};

export const update = async (req: Request, res: Response): Promise<Response> => {
  const { companyId, profile } = req.user;

  if (profile !== "admin") {
    throw new AppError("Somente o administrador pode alterar a chave Pix.", 403);
  }

  const name = String(req.body.name || "").trim();
  const { keyType } = req.body;

  if (!name || name.length > 100) {
    throw new AppError("Informe o nome do recebedor.", 400);
  }
  if (!PIX_TYPES.includes(keyType)) {
    throw new AppError("Tipo de chave inválido.", 400);
  }

  const key = normalizePixKey(keyType, req.body.key);
  if (!key) {
    throw new AppError("Chave Pix inválida para o tipo escolhido.", 400);
  }

  const value = JSON.stringify({ name, keyType, key });
  const setting = await Setting.findOne({ where: { companyId, key: SETTING_KEY } });

  if (setting) {
    await setting.update({ value });
  } else {
    await Setting.create({ companyId, key: SETTING_KEY, value } as any);
  }

  return res.json({ name, keyType, key });
};

export const send = async (req: Request, res: Response): Promise<Response> => {
  const { companyId } = req.user;
  const ticket = await ShowTicketService(req.params.ticketId, companyId);

  if (ticket.channel !== "whatsapp") {
    throw new AppError("A chave Pix só pode ser enviada em conversas do WhatsApp.", 400);
  }

  const pix = await findPixKey(companyId);
  if (!pix) {
    throw new AppError("Nenhuma chave Pix cadastrada.", 400);
  }

  const contact = await Contact.findByPk(ticket.contactId);
  if (!contact) {
    throw new AppError("Contato do ticket não encontrado", 404);
  }

  const wbot: any = await GetTicketWbot(ticket);
  const jid = getJidOf(ticket.isGroup ? `${contact.number}@g.us` : contact);
  const message = generateWAMessageFromContent(
    jid,
    buildPixContent(pix, `PIX${ticket.id}T${Date.now()}`) as any,
    { userJid: wbot.user.id }
  );

  await wbot.relayMessage(jid, message.message, { messageId: message.key.id });
  await verifyMessage(message, ticket, contact);
  SetTicketMessagesAsRead(ticket);

  return res.send();
};
