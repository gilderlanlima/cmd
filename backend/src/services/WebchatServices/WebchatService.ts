import crypto from "crypto";
import AppError from "../../errors/AppError";
import CompaniesSettings from "../../models/CompaniesSettings";
import Contact from "../../models/Contact";
import ContactCustomField from "../../models/ContactCustomField";
import Message from "../../models/Message";
import Ticket from "../../models/Ticket";
import TicketTraking from "../../models/TicketTraking";
import User from "../../models/User";
import UserRating from "../../models/UserRating";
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

export interface DadosDoVisitante {
  name?: string;
  phone?: string;
  company?: string;
  email?: string;
}

const limpar = (v: unknown, max: number): string => String(v || "").replace(/\s+/g, " ").trim().slice(0, max);

const gravarInfo = async (contactId: number, name: string, value: string): Promise<void> => {
  if (!value) return;
  const atual = await ContactCustomField.findOne({ where: { contactId, name } });
  if (atual) {
    if (atual.value !== value) await atual.update({ value });
  } else {
    await ContactCustomField.create({ contactId, name, value } as any);
  }
};

const contatoDoVisitante = async (
  whatsapp: Whatsapp,
  visitorId: string,
  dados: DadosDoVisitante
): Promise<{ contact: Contact; novo: boolean }> => {
  const number = `wc${visitorId}`;
  const nome = limpar(dados.name, 60);
  const empresa = limpar(dados.company, 80);
  const telefone = String(dados.phone || "").replace(/\D/g, "");
  const email = limpar(dados.email, 120).toLowerCase();
  if (telefone && (telefone.length < 10 || telefone.length > 15)) throw new AppError("ERR_WEBCHAT_PHONE", 400);

  // O nome mostrado na lista de atendimentos ja traz a empresa, quando o site a informa.
  const nomeExibido = nome ? (empresa ? `${nome} - ${empresa}` : nome) : "";

  let contact = await Contact.findOne({ where: { companyId: whatsapp.companyId, number } });
  const novo = !contact;

  if (!contact) {
    if (!telefone) throw new AppError("ERR_WEBCHAT_PHONE", 400);
    contact = await Contact.create({
      name: nomeExibido || `Visitante ${visitorId.slice(0, 6)}`,
      number,
      isGroup: false,
      companyId: whatsapp.companyId,
      channel: "webchat",
      whatsappId: whatsapp.id,
      ...(email ? { email } : {})
    } as any);
  } else if (nomeExibido && contact.name !== nomeExibido) {
    await contact.update({ name: nomeExibido });
  }
  if (email && contact.email !== email) await contact.update({ email });

  await gravarInfo(contact.id, "WhatsApp", telefone);
  await gravarInfo(contact.id, "Empresa", empresa);

  return { contact, novo };
};

/** Atualiza nome (com empresa) e WhatsApp de um visitante que ja conversou, sem criar contato novo. */
export const atualizarDadosDoVisitante = async (
  whatsapp: Whatsapp,
  visitorId: string,
  dados: DadosDoVisitante
): Promise<void> => {
  const existe = await Contact.findOne({
    where: { companyId: whatsapp.companyId, number: `wc${visitorId}` },
    attributes: ["id"]
  });
  if (!existe) return;
  await contatoDoVisitante(whatsapp, visitorId, dados);
};

export const receberDoVisitante = async (
  whatsapp: Whatsapp,
  visitorId: string,
  dados: DadosDoVisitante,
  texto: string
): Promise<{ id: number; ticketId: number }> => {
  const body = String(texto || "").trim().slice(0, 2000);
  if (!body) throw new AppError("ERR_WEBCHAT_EMPTY", 400);

  const { contact, novo } = await contatoDoVisitante(whatsapp, visitorId, dados);
  const settings = await CompaniesSettings.findOne({ where: { companyId: whatsapp.companyId } });
  const ticket = await FindOrCreateTicketService(
    contact, whatsapp, 1, whatsapp.companyId, null, null, null, "webchat", false, false, settings, false, false
  );

  // Nota interna com os dados de contato, so na primeira conversa do visitante.
  if (novo) {
    const telefone = String(dados.phone || "").replace(/\D/g, "");
    const empresa = limpar(dados.company, 80);
    await CreateMessageService({
      companyId: whatsapp.companyId,
      messageData: {
        wid: `WCN-${Date.now()}-${crypto.randomBytes(4).toString("hex")}`,
        ticketId: ticket.id,
        contactId: undefined,
        body: `Dados do contato (Web Chat)\nNome: ${limpar(dados.name, 60) || "-"}\nWhatsApp: ${telefone}${empresa ? `\nEmpresa: ${empresa}` : ""}`,
        fromMe: true,
        read: true,
        mediaType: "extendedTextMessage",
        ack: 2,
        isPrivate: true
      }
    });
  }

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

  return { id: message.id, ticketId: ticket.id };
};

export const mensagensDoVisitante = async (whatsapp: Whatsapp, visitorId: string, depoisDe: number) => {
  const contact = await Contact.findOne({
    where: { companyId: whatsapp.companyId, number: `wc${visitorId}` }
  });
  if (!contact) return [];

  const tickets = await Ticket.findAll({
    where: { contactId: contact.id, whatsappId: whatsapp.id },
    attributes: ["id", "status", "updatedAt", "userId"]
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

  const itens: { id: number | string; body: string; fromMe: boolean; kind: string; createdAt: Date; ticketId?: number; rated?: boolean }[] =
    mensagens.map(m => ({
      id: m.id,
      body: m.body,
      fromMe: Boolean(m.fromMe),
      kind: "message",
      createdAt: m.createdAt
    }));

  // Atendimento encerrado no CRM: aparece na conversa com data e hora (chave estavel por ticket).
  const fechados = tickets.filter(t => t.status === "closed");
  const tracking = fechados.length
    ? await TicketTraking.findAll({ where: { ticketId: { [Op.in]: fechados.map(t => t.id) } } })
    : [];
  const avaliados = fechados.length
    ? await UserRating.findAll({ where: { ticketId: { [Op.in]: fechados.map(t => t.id) } }, attributes: ["ticketId"] })
    : [];
  fechados.forEach(t => {
    const quando =
      tracking
        .filter(tr => tr.ticketId === t.id && (tr.finishedAt || tr.closedAt))
        .map(tr => tr.finishedAt || tr.closedAt)
        .sort((x, y) => new Date(y).getTime() - new Date(x).getTime())[0] || t.updatedAt;
    itens.push({
      id: `closed-${t.id}`,
      body: "",
      fromMe: true,
      kind: "closed",
      createdAt: new Date(quando),
      ticketId: t.id,
      rated: avaliados.some(a => a.ticketId === t.id)
    });
  });

  // Atendente que aceitou o ticket: avisa o visitante com o nome dele (chave estavel por ticket e atendente).
  const abertos = tickets.filter(t => t.status !== "closed" && t.userId);
  if (abertos.length) {
    const usuarios = await User.findAll({
      where: { id: { [Op.in]: abertos.map(t => t.userId) } },
      attributes: ["id", "name"]
    });
    const iniciados = await TicketTraking.findAll({ where: { ticketId: { [Op.in]: abertos.map(t => t.id) } } });
    abertos.forEach(t => {
      const nome = usuarios.find(u => u.id === t.userId)?.name;
      if (!nome) return;
      const inicio = iniciados
        .filter(tr => tr.ticketId === t.id && tr.startedAt)
        .map(tr => tr.startedAt)
        .sort((x, y) => new Date(y).getTime() - new Date(x).getTime())[0];
      itens.push({
        id: `agent-${t.id}-${t.userId}`,
        body: nome,
        fromMe: true,
        kind: "agent",
        createdAt: new Date(inicio || t.updatedAt)
      });
    });
  }

  return itens.sort((x, y) => new Date(x.createdAt).getTime() - new Date(y.createdAt).getTime());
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

/** Avaliacao do atendimento pelo visitante (1 a 5 estrelas, gravada na escala 0-10 do CRM). */
export const avaliarAtendimento = async (
  whatsapp: Whatsapp,
  visitorId: string,
  ticketId: number,
  estrelas: number
): Promise<void> => {
  const nota = Math.round(Number(estrelas));
  if (!(nota >= 1 && nota <= 5)) throw new AppError("ERR_WEBCHAT_RATING", 400);

  const contact = await Contact.findOne({
    where: { companyId: whatsapp.companyId, number: `wc${visitorId}` },
    attributes: ["id"]
  });
  const ticket = contact
    ? await Ticket.findOne({ where: { id: Number(ticketId) || 0, contactId: contact.id, whatsappId: whatsapp.id } })
    : null;
  if (!ticket || ticket.status !== "closed") throw new AppError("ERR_WEBCHAT_RATING", 400);

  if (await UserRating.findOne({ where: { ticketId: ticket.id } })) return;

  await UserRating.create({
    ticketId: ticket.id,
    companyId: ticket.companyId,
    userId: ticket.userId || null,
    rate: nota * 2
  } as any);
  await TicketTraking.update(
    { rated: true, ratingAt: new Date() },
    { where: { ticketId: ticket.id } }
  );
};
