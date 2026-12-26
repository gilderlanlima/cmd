import crypto from "crypto";
import AppError from "../../errors/AppError";
import CompaniesSettings from "../../models/CompaniesSettings";
import Contact from "../../models/Contact";
import Message from "../../models/Message";
import Ticket from "../../models/Ticket";
import Whatsapp from "../../models/Whatsapp";
import FindOrCreateTicketService from "../TicketServices/FindOrCreateTicketService";
import CreateMessageService from "../MessageServices/CreateMessageService";

/**
 * Canal Web Chat: o visitante do site conversa pelo widget e cada conversa vira um
 * ticket do CRM. A conexao e uma linha de Whatsapp com channel "webchat"; o token
 * dela vai no codigo de instalacao.
 */
const VISITOR_FORMAT = /^[a-f0-9]{16,40}$/;

export const gerarTokenDoCanal = (): string => `wc_${crypto.randomBytes(16).toString("hex")}`;

export const conexaoDoToken = async (token: string): Promise<Whatsapp> => {
  const whatsapp = token
    ? await Whatsapp.findOne({ where: { token, channel: "webchat" } })
    : null;
  if (!whatsapp) throw new AppError("ERR_WEBCHAT_NOT_FOUND", 404);
  return whatsapp;
};

// shortcut: limite em memoria por processo; trocar por Redis se houver mais de uma replica do backend.
const janelas = new Map<string, { inicio: number; total: number }>();
export const limitarTaxa = (chave: string, maximo = 30, janelaMs = 60_000): void => {
  const agora = Date.now();
  const atual = janelas.get(chave);
  if (!atual || agora - atual.inicio > janelaMs) {
    janelas.set(chave, { inicio: agora, total: 1 });
    return;
  }
  atual.total += 1;
  if (atual.total > maximo) throw new AppError("ERR_WEBCHAT_RATE_LIMIT", 429);
};

export const validarVisitante = (visitorId: unknown): string => {
  const id = String(visitorId || "");
  if (!VISITOR_FORMAT.test(id)) throw new AppError("ERR_WEBCHAT_VISITOR", 400);
  return id;
};

const contatoDoVisitante = async (whatsapp: Whatsapp, visitorId: string, nome?: string): Promise<Contact> => {
  const number = `wc${visitorId}`;
  const existente = await Contact.findOne({ where: { companyId: whatsapp.companyId, number } });
  if (existente) {
    const limpo = (nome || "").trim().slice(0, 60);
    if (limpo && existente.name !== limpo) await existente.update({ name: limpo });
    return existente;
  }

  return Contact.create({
    name: (nome || "").trim().slice(0, 60) || `Visitante ${visitorId.slice(0, 6)}`,
    number,
    isGroup: false,
    companyId: whatsapp.companyId,
    channel: "webchat",
    whatsappId: whatsapp.id
  } as any);
};

export const receberDoVisitante = async (
  whatsapp: Whatsapp,
  visitorId: string,
  nome: string | undefined,
  texto: string
): Promise<{ id: number }> => {
  const body = String(texto || "").trim().slice(0, 2000);
  if (!body) throw new AppError("ERR_WEBCHAT_EMPTY", 400);

  const contact = await contatoDoVisitante(whatsapp, visitorId, nome);
  const settings = await CompaniesSettings.findOne({ where: { companyId: whatsapp.companyId } });
  const ticket = await FindOrCreateTicketService(
    contact, whatsapp, 1, whatsapp.companyId, null, null, null, "webchat", false, false, settings, false, false
  );

  const message = await CreateMessageService({
    companyId: whatsapp.companyId,
    messageData: {
      wid: `WCV-${Date.now()}-${crypto.randomBytes(4).toString("hex")}`,
      ticketId: ticket.id,
      contactId: contact.id,
      body,
      fromMe: false,
      read: false,
      mediaType: "conversation",
      ack: 0
    }
  });
  await ticket.update({ lastMessage: body });

  return { id: message.id };
};

export const mensagensDoVisitante = async (whatsapp: Whatsapp, visitorId: string, depoisDe: number) => {
  const contact = await Contact.findOne({
    where: { companyId: whatsapp.companyId, number: `wc${visitorId}` }
  });
  if (!contact) return [];

  const tickets = await Ticket.findAll({
    where: { contactId: contact.id, whatsappId: whatsapp.id },
    attributes: ["id"]
  });
  if (tickets.length === 0) return [];

  const { Op } = await import("sequelize");
  const mensagens = await Message.findAll({
    where: {
      ticketId: { [Op.in]: tickets.map(t => t.id) },
      isPrivate: { [Op.not]: true },
      id: { [Op.gt]: depoisDe }
    },
    order: [["id", "ASC"]],
    limit: 100
  });

  return mensagens.map(m => ({
    id: m.id,
    body: m.body,
    fromMe: Boolean(m.fromMe),
    createdAt: m.createdAt
  }));
};

export const registrarRespostaDoAtendente = async (ticket: Ticket, body: string): Promise<void> => {
  await CreateMessageService({
    companyId: ticket.companyId,
    messageData: {
      wid: `WCA-${Date.now()}-${crypto.randomBytes(4).toString("hex")}`,
      ticketId: ticket.id,
      contactId: undefined,
      body,
      fromMe: true,
      read: true,
      mediaType: "extendedTextMessage",
      ack: 2
    }
  });
  await ticket.update({ lastMessage: body });
};
