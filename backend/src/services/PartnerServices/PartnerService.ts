import crypto from "crypto";
import axios from "axios";
import AppError from "../../errors/AppError";
import sequelize from "../../database";
import Company from "../../models/Company";
import CompaniesSettings from "../../models/CompaniesSettings";
import Contact from "../../models/Contact";
import Message from "../../models/Message";
import PartnerCompany from "../../models/PartnerCompany";
import PartnerLink from "../../models/PartnerLink";
import Plan from "../../models/Plan";
import Ticket from "../../models/Ticket";
import User from "../../models/User";
import Whatsapp from "../../models/Whatsapp";
import CreateWhatsAppService from "../WhatsappService/CreateWhatsAppService";
import logger from "../../utils/logger";

/**
 * Integração com o BolsoOS: cada empresa do ERP vira uma empresa do CRM, com a
 * própria chave de API e o próprio número de WhatsApp. O BolsoOS só conhece a
 * chave da empresa; o painel do CRM mostra e administra tudo.
 */
export const sha256 = (valor: string): string =>
  crypto.createHash("sha256").update(valor).digest("hex");

export const gerarChave = (): string => `bos_${crypto.randomBytes(24).toString("hex")}`;

export const chaveDoParceiroConfere = (recebida: string): boolean => {
  const esperada = process.env.BOLSOOS_PARTNER_KEY || "";
  if (!esperada || !recebida) return false;
  const a = Buffer.from(sha256(esperada));
  const b = Buffer.from(sha256(recebida));
  return crypto.timingSafeEqual(a, b);
};

export const statusDaConexao = (whatsapp: Whatsapp): string => {
  switch (whatsapp.status) {
    case "CONNECTED":
      return "connected";
    case "qrcode":
      return "qrcode";
    case "OPENING":
    case "PENDING":
    case "TIMEOUT":
      return "connecting";
    default:
      return "disconnected";
  }
};

export const dadosDaConexao = (whatsapp: Whatsapp) => ({
  id: whatsapp.id,
  name: whatsapp.name,
  status: statusDaConexao(whatsapp),
  phone: whatsapp.status === "CONNECTED" ? whatsapp.number || null : null
});

interface ProvisionData {
  name?: string;
  tradeName?: string;
  cnpj?: string;
  email?: string;
}

const planoPadrao = async (): Promise<Plan> => {
  const id = Number(process.env.BOLSOOS_PLAN_ID || 0);
  const plano = id
    ? await Plan.findByPk(id)
    : await Plan.findOne({ order: [["id", "ASC"]] });
  if (!plano) throw new AppError("ERR_PARTNER_NO_PLAN", 422);
  return plano;
};

/** O nome da empresa é único no CRM: se já existe uma com o mesmo nome, a do BolsoOS ganha um sufixo. */
const nomeLivre = async (nome: string, externalId: string): Promise<string> => {
  if (!(await Company.findOne({ where: { name: nome } }))) return nome;
  const comSufixo = `${nome} (BolsoOS)`;
  if (!(await Company.findOne({ where: { name: comSufixo } }))) return comSufixo;
  return `${nome} (BolsoOS ${externalId})`;
};

/** O e-mail também não pode repetir: se já é de outro usuário ou empresa, usa o endereço próprio da integração. */
const emailLivre = async (email: string, externalId: string): Promise<string> => {
  const emUso = (await User.findOne({ where: { email } })) || (await Company.findOne({ where: { email } }));
  return emUso ? `${externalId}@bolsoos.integracao`.toLowerCase() : email;
};

/** Cadastra a empresa (ou devolve a que já existe). A chave só vem na criação. */
export const provisionarEmpresa = async (
  externalId: string,
  data: ProvisionData
): Promise<{ partner: PartnerCompany; apiKey?: string }> => {
  const existente = await PartnerCompany.findOne({ where: { externalId } });
  if (existente) return { partner: existente };

  const plano = await planoPadrao();
  const nome = await nomeLivre((data.tradeName || data.name || externalId).trim(), externalId);
  const email = await emailLivre((data.email || `${externalId}@bolsoos.integracao`).toLowerCase(), externalId);
  const apiKey = gerarChave();

  const t = await sequelize.transaction();
  let company: Company;
  let partner: PartnerCompany;

  try {
    company = await Company.create(
      {
        name: nome,
        email,
        status: true,
        planId: plano.id,
        dueDate: "2099-12-31",
        recurrence: "MENSAL",
        document: (data.cnpj || "").replace(/\D/g, ""),
        generateInvoice: false
      },
      { transaction: t }
    );

    await User.create(
      {
        name: nome,
        email,
        password: crypto.randomBytes(12).toString("hex"),
        profile: "admin",
        companyId: company.id
      },
      { transaction: t }
    );

    await CompaniesSettings.create(
      {
        companyId: company.id,
        hoursCloseTicketsAuto: "9999999999",
        chatBotType: "text",
        acceptCallWhatsapp: "enabled",
        userRandom: "enabled",
        sendGreetingMessageOneQueues: "enabled",
        sendSignMessage: "enabled",
        sendFarewellWaitingTicket: "disabled",
        userRating: "disabled",
        sendGreetingAccepted: "enabled",
        CheckMsgIsGroup: "enabled",
        sendQueuePosition: "disabled",
        scheduleType: "disabled",
        acceptAudioMessageContact: "enabled",
        sendMsgTransfTicket: "disabled",
        enableLGPD: "disabled",
        requiredTag: "disabled",
        lgpdDeleteMessage: "disabled",
        lgpdHideNumber: "disabled",
        lgpdConsent: "disabled",
        lgpdLink: "",
        lgpdMessage: "",
        createdAt: new Date(),
        updatedAt: new Date(),
        closeTicketOnTransfer: false,
        DirectTicketsToWallets: false
      },
      { transaction: t }
    );

    partner = await PartnerCompany.create(
      { companyId: company.id, externalId, apiKeyHash: sha256(apiKey) },
      { transaction: t }
    );

    await t.commit();
  } catch (error) {
    await t.rollback();
    logger.error(error, "[BolsoOS] falha ao cadastrar empresa");
    throw new AppError("ERR_PARTNER_CREATE_FAILED", 500);
  }

  await garantirConexao(partner);

  return { partner, apiKey };
};

/** Toda empresa ligada tem uma conexão de WhatsApp; cria quando faltar. */
export const garantirConexao = async (partner: PartnerCompany): Promise<Whatsapp> => {
  if (partner.whatsappId) {
    const atual = await Whatsapp.findByPk(partner.whatsappId);
    if (atual) return atual;
  }

  const { whatsapp } = await CreateWhatsAppService({
    name: "BolsoOS",
    status: "DISCONNECTED",
    companyId: partner.companyId,
    token: crypto.randomBytes(16).toString("hex"),
    isDefault: true
  });

  await partner.update({ whatsappId: whatsapp.id });

  return whatsapp;
};

export const girarChave = async (partner: PartnerCompany): Promise<string> => {
  const apiKey = gerarChave();
  await partner.update({ apiKeyHash: sha256(apiKey) });
  return apiKey;
};

export const parceiroDaChave = async (chave: string): Promise<PartnerCompany | null> =>
  chave ? PartnerCompany.findOne({ where: { apiKeyHash: sha256(chave) } }) : null;

const frontendBase = (): string =>
  (process.env.FRONTEND_URL || "").replace(/\/+$/, "");

/** Link público de conexão. O token só aparece aqui; no banco fica o hash. */
export const criarLink = async (companyId: number, horas = 24): Promise<string> => {
  const token = crypto.randomBytes(24).toString("hex");

  await PartnerLink.destroy({ where: { companyId } });
  await PartnerLink.create({
    companyId,
    tokenHash: sha256(token),
    expiresAt: new Date(Date.now() + horas * 3600 * 1000)
  });

  return `${frontendBase()}/conectar/${token}`;
};

export const empresaDoLink = async (token: string): Promise<PartnerCompany | null> => {
  const link = await PartnerLink.findOne({ where: { tokenHash: sha256(token) } });
  if (!link || link.expiresAt.getTime() < Date.now()) return null;
  return PartnerCompany.findOne({ where: { companyId: link.companyId } });
};

export const notificar = async (
  partner: PartnerCompany,
  event: string,
  data: Record<string, unknown>
): Promise<void> => {
  if (!partner.webhookUrl || !partner.webhookSecret) return;

  const corpo = JSON.stringify({
    id: crypto.randomUUID(),
    event,
    data,
    createdAt: new Date().toISOString()
  });
  const agora = String(Math.floor(Date.now() / 1000));
  const assinatura = crypto
    .createHmac("sha256", partner.webhookSecret)
    .update(`${agora}.${corpo}`)
    .digest("hex");

  try {
    // O ERP valida o nome histórico dos cabeçalhos.
    await axios.post(partner.webhookUrl, corpo, {
      timeout: 15000,
      headers: {
        "Content-Type": "application/json",
        "X-AzulClaro-Timestamp": agora,
        "X-AzulClaro-Signature": `sha256=${assinatura}`
      }
    });
    await partner.update({ lastEventAt: new Date(), lastError: null });
  } catch (error) {
    await partner.update({
      lastError: `Aviso ${event} não entregue: ${error.message}`.slice(0, 300)
    });
  }
};

const parceiroPorConexao = new Map<number, { partner: PartnerCompany | null; ate: number }>();

const parceiroDaConexao = async (whatsappId: number): Promise<PartnerCompany | null> => {
  const guardado = parceiroPorConexao.get(whatsappId);
  if (guardado && guardado.ate > Date.now()) return guardado.partner;

  const partner = await PartnerCompany.findOne({ where: { whatsappId } });
  parceiroPorConexao.set(whatsappId, { partner, ate: Date.now() + 60_000 });
  return partner;
};

// A conexao pode estar na empresa do cliente ou na da plataforma: o vinculo e pela conexao do ticket.
const parceiroDaMensagem = async (message: Message): Promise<PartnerCompany | null> => {
  if (!message.ticketId) return null;
  const ticket = await Ticket.findByPk(message.ticketId, { attributes: ["whatsappId"] });
  return ticket?.whatsappId ? parceiroDaConexao(ticket.whatsappId) : null;
};

/** Avisa o BolsoOS da conexão, dos recibos e das respostas, sem nunca atrapalhar o CRM. */
export const registrarAvisos = (): void => {
  Whatsapp.addHook("afterUpdate", async (whatsapp: Whatsapp) => {
    try {
      if (!whatsapp.changed("status")) return;
      if (whatsapp.status !== "CONNECTED" && whatsapp.status !== "DISCONNECTED") return;

      const partner = await PartnerCompany.findOne({ where: { whatsappId: whatsapp.id } });
      if (!partner) return;

      if (whatsapp.status === "CONNECTED") {
        await notificar(partner, "connection.connected", { phone: whatsapp.number || null });
      } else {
        await notificar(partner, "connection.lost", {});
      }
    } catch (error) {
      logger.warn(error, "[BolsoOS] aviso de conexão falhou");
    }
  });

  Message.addHook("afterCreate", async (message: Message) => {
    try {
      if (message.fromMe || !message.body || !message.contactId) return;

      const partner = await parceiroDaMensagem(message);
      if (!partner) return;

      const contato = await Contact.findByPk(message.contactId);
      if (!contato || contato.isGroup) return;

      await notificar(partner, "message.received", {
        id: message.wid,
        from: contato.number,
        body: message.body
      });
    } catch (error) {
      logger.warn(error, "[BolsoOS] aviso de resposta falhou");
    }
  });

  Message.addHook("afterUpdate", async (message: Message) => {
    try {
      if (!message.fromMe || !message.changed("ack")) return;
      if (message.ack !== 2 && message.ack !== 3) return;

      const partner = await parceiroDaMensagem(message);
      if (!partner) return;

      await notificar(partner, message.ack >= 3 ? "message.read" : "message.delivered", {
        id: message.wid
      });
    } catch (error) {
      logger.warn(error, "[BolsoOS] aviso de recibo falhou");
    }
  });
};
