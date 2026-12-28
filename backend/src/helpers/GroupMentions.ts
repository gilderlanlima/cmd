import { Op } from "sequelize";
import Contact from "../models/Contact";
import Message from "../models/Message";
import Ticket from "../models/Ticket";
import WhatsappLidMap from "../models/WhatsapplidMap";

export interface Mention {
  id: string;
  name: string;
}

const MENTION_JID = /^\d+(:\d+)?@(s\.whatsapp\.net|lid)$/;

// "5519999999999:3@s.whatsapp.net" -> "5519999999999"
export const jidUser = (jid: string): string => jid.split("@")[0].split(":")[0];

// Nome conhecido no CRM para cada participante (chave: parte numerica do JID)
export const resolveNames = async (
  jids: string[],
  companyId: number,
  groupContactId: number
): Promise<Map<string, string>> => {
  const names = new Map<string, string>();
  const users = jids.map(jidUser);
  if (!users.length) return names;

  const keep = (user: string, name?: string) => {
    if (name && name.replace(/\D/g, "") !== name && !names.has(user)) {
      names.set(user, name);
    }
  };

  const contacts = await Contact.findAll({
    where: {
      companyId,
      isGroup: false,
      [Op.or]: [
        { number: { [Op.in]: users } },
        { lid: { [Op.in]: [...jids, ...users.map(u => `${u}@lid`)] } }
      ]
    },
    attributes: ["name", "number", "lid"]
  });
  contacts.forEach(c => {
    keep(c.number, c.name);
    if (c.lid) keep(jidUser(c.lid), c.name);
  });

  const maps = await WhatsappLidMap.findAll({
    where: { companyId, lid: { [Op.in]: users } },
    include: [{ model: Contact, as: "contact", attributes: ["name"] }]
  });
  maps.forEach(m => keep(m.lid, m.contact?.name));

  // Quem ja escreveu neste grupo
  const sent = await Message.findAll({
    where: { companyId, participant: { [Op.in]: jids } },
    include: [
      { model: Contact, as: "contact", attributes: ["name"] },
      {
        model: Ticket,
        as: "ticket",
        attributes: [],
        where: { contactId: groupContactId, companyId }
      }
    ],
    attributes: ["participant"],
    order: [["createdAt", "DESC"]],
    limit: 500
  });
  sent.forEach(m => keep(jidUser(m.participant), m.contact?.name));

  return names;
};

// Troca "@Nome" pelo "@numero" que o WhatsApp entende
export const applyMentions = (
  body: string,
  mentions: Mention[] = []
): { text: string; mentionedJid: string[] } => {
  let text = body;
  const mentionedJid: string[] = [];

  [...(Array.isArray(mentions) ? mentions : [])]
    .filter(m => m && typeof m.name === "string" && m.name && MENTION_JID.test(m.id))
    .sort((a, b) => b.name.length - a.name.length)
    .forEach(({ id, name }) => {
      if (!text.includes(`@${name}`)) return;
      text = text.split(`@${name}`).join(`@${jidUser(id)}`);
      mentionedJid.push(id);
    });

  return { text, mentionedJid };
};

// Caminho inverso, para o CRM exibir o nome nas mensagens do grupo
export const namesInBody = async (
  body: string,
  msg: any,
  ticket: Ticket
): Promise<string> => {
  if (!body || !ticket.isGroup) return body;

  const content: any = Object.values(msg?.message || {}).find(
    (v: any) => v?.contextInfo?.mentionedJid?.length
  );
  if (!content) return body;

  try {
    const jids: string[] = content.contextInfo.mentionedJid;
    const names = await resolveNames(jids, ticket.companyId, ticket.contactId);
    return jids.reduce((text, jid) => {
      const user = jidUser(jid);
      const name = names.get(user);
      return name ? text.split(`@${user}`).join(`@${name}`) : text;
    }, body);
  } catch (error) {
    console.log("Erro ao resolver nomes das marcacoes", error);
    return body;
  }
};
