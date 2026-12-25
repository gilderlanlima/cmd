import { Request, Response } from "express";
import fs from "fs";
import path from "path";
import { Op } from "sequelize";
import crypto from "crypto";
import User from "../models/User";
import AppError from "../errors/AppError";
import Company from "../models/Company";
import Message from "../models/Message";
import PartnerCompany from "../models/PartnerCompany";
import Plan from "../models/Plan";
import Whatsapp from "../models/Whatsapp";
import { getWbot, removeWbot } from "../libs/wbot";
import Ticket from "../models/Ticket";
import logger from "../utils/logger";
import DeleteBaileysService from "../services/BaileysServices/DeleteBaileysService";
import { StartWhatsAppSession } from "../services/WbotServices/StartWhatsAppSession";
import SendWhatsAppMessageAPI from "../services/WbotServices/SendWhatsAppMessageAPI";
import SendWhatsAppMedia from "../services/WbotServices/SendWhatsAppMedia";
import {
  verifyMediaMessage,
  verifyMessage
} from "../services/WbotServices/wbotMessageListener";
import { createContact } from "./ApiController";
import {
  criarLink,
  dadosDaConexao,
  empresaDoLink,
  garantirConexao,
  girarChave,
  provisionarEmpresa,
  statusDaConexao
} from "../services/PartnerServices/PartnerService";

type ComParceiro = Request & { partner: PartnerCompany };

const conexaoDaEmpresa = async (partner: PartnerCompany, id?: string) => {
  const whatsapp = await garantirConexao(partner);
  if (id && Number(id) !== whatsapp.id) {
    throw new AppError("ERR_CONNECTION_NOT_FOUND", 404);
  }
  return whatsapp;
};

const sessaoAtiva = (whatsappId: number): boolean => {
  try {
    return Boolean(getWbot(whatsappId));
  } catch {
    return false;
  }
};

/** O pareamento só termina quando a pessoa lê o QR: não se espera por ele aqui. */
const iniciarSessao = async (whatsapp: Whatsapp) => {
  if (whatsapp.status === "CONNECTED" || (sessaoAtiva(whatsapp.id) && whatsapp.status !== "DISCONNECTED")) {
    return;
  }
  await whatsapp.update({ session: "" });
  StartWhatsAppSession(whatsapp, whatsapp.companyId).catch(error =>
    logger.error(error, "[BolsoOS] falha ao iniciar a sessão")
  );
};

const encerrarSessao = async (whatsapp: Whatsapp) => {
  await DeleteBaileysService(whatsapp.id);
  try {
    const wbot = getWbot(whatsapp.id);
    await wbot.logout();
    wbot.ws.close();
  } catch {
    // Sem sessão ativa: só resta marcar como desconectada.
  }
  await whatsapp.update({ status: "DISCONNECTED", qrcode: "", number: "" });
};

/** Contagem de mensagens enviadas no mes pela conexao (nao pela empresa, que pode mudar). */
const mensagensDoMes = async (whatsappId: number | null): Promise<number> => {
  if (!whatsappId) return 0;
  const inicioDoMes = new Date();
  inicioDoMes.setDate(1);
  inicioDoMes.setHours(0, 0, 0, 0);
  return Message.count({
    where: { fromMe: true, createdAt: { [Op.gte]: inicioDoMes } },
    include: [{ model: Ticket, as: "ticket", attributes: [], where: { whatsappId }, required: true }]
  });
};

/**
 * Leva a conexao para outra empresa do CRM (a da plataforma ou a do cliente). Uma sessao
 * ativa e reiniciada na empresa nova sem pedir o QR de novo (a autenticacao fica guardada).
 */
const moverConexao = async (whatsapp: Whatsapp, destinoCompanyId: number, nome: string): Promise<void> => {
  if (whatsapp.companyId === destinoCompanyId) return;

  const ativa = sessaoAtiva(whatsapp.id);
  if (ativa) {
    const antigo = getWbot(whatsapp.id);
    antigo.ev.removeAllListeners("connection.update");
    await removeWbot(whatsapp.id, false);
    try {
      antigo.ws.close();
    } catch {
      // Ja fechada.
    }
  }

  await whatsapp.update({ companyId: destinoCompanyId, name: nome, isDefault: false });

  if (ativa) {
    const atual = await Whatsapp.findByPk(whatsapp.id);
    StartWhatsAppSession(atual, destinoCompanyId).catch(error =>
      logger.error(error, "[BolsoOS] falha ao reiniciar a sessao apos mover a conexao")
    );
  }
};

/* ---------- Chave do parceiro ---------- */

export const cadastrarEmpresa = async (req: Request, res: Response): Promise<Response> => {
  const externalId = String(req.params.externalId || "").trim();
  if (!/^[A-Za-z0-9._-]{1,80}$/.test(externalId)) {
    throw new AppError("ERR_INVALID_EXTERNAL_ID", 422);
  }

  const { partner, apiKey } = await provisionarEmpresa(externalId, req.body || {});

  return res.json({ id: partner.companyId, externalId, ...(apiKey ? { apiKey } : {}) });
};

export const girarChaveDaEmpresa = async (req: Request, res: Response): Promise<Response> => {
  const partner = await PartnerCompany.findOne({
    where: { externalId: String(req.params.externalId) }
  });
  if (!partner) throw new AppError("ERR_COMPANY_NOT_FOUND", 404);

  return res.json({ apiKey: await girarChave(partner) });
};

/* ---------- Chave da empresa ---------- */

export const empresa = async (req: Request, res: Response): Promise<Response> => {
  const { partner } = req as ComParceiro;
  const company = await Company.findByPk(partner.companyId);

  return res.json({
    name: company?.name,
    subscriptions: [{ planName: "CRM BolsoOS" }],
    limits: null,
    usage: { monthMessages: await mensagensDoMes(partner.whatsappId) }
  });
};

export const listarConexoes = async (req: Request, res: Response): Promise<Response> => {
  const { partner } = req as ComParceiro;
  return res.json([dadosDaConexao(await garantirConexao(partner))]);
};

export const criarConexao = listarConexoes;

export const mostrarConexao = async (req: Request, res: Response): Promise<Response> => {
  const { partner } = req as ComParceiro;
  const whatsapp = await conexaoDaEmpresa(partner, req.params.id);
  await whatsapp.reload();
  return res.json(dadosDaConexao(whatsapp));
};

export const iniciarConexao = async (req: Request, res: Response): Promise<Response> => {
  const { partner } = req as ComParceiro;
  const whatsapp = await conexaoDaEmpresa(partner, req.params.id);
  await iniciarSessao(whatsapp);
  return res.json(dadosDaConexao(whatsapp));
};

export const desconectarConexao = async (req: Request, res: Response): Promise<Response> => {
  const { partner } = req as ComParceiro;
  const whatsapp = await conexaoDaEmpresa(partner, req.params.id);
  await encerrarSessao(whatsapp);
  return res.json(dadosDaConexao(whatsapp));
};

export const gerarLinkDeConexao = async (req: Request, res: Response): Promise<Response> => {
  const { partner } = req as ComParceiro;
  await conexaoDaEmpresa(partner, req.params.id);
  const horas = Math.min(Math.max(Number(req.body?.expiresInHours) || 24, 1), 72);
  return res.json({ url: await criarLink(partner.companyId, horas) });
};

export const registrarWebhook = async (req: Request, res: Response): Promise<Response> => {
  const { partner } = req as ComParceiro;
  const url = String(req.body?.url || "");
  if (!/^https?:\/\//i.test(url)) throw new AppError("ERR_INVALID_WEBHOOK_URL", 422);

  const secret = crypto.randomBytes(24).toString("hex");
  await partner.update({ webhookUrl: url, webhookSecret: secret, lastError: null });

  return res.json({ id: partner.id, url, secret });
};

const enviadas = new Map<string, { id: string; ate: number }>();

export const enviarMensagem = async (req: Request, res: Response): Promise<Response> => {
  const { partner } = req as ComParceiro;
  const { to, body = "", media } = req.body || {};

  const numero = String(to || "").replace(/\D/g, "");
  if (numero.length < 10 || numero.length > 15) throw new AppError("ERR_INVALID_NUMBER", 422);

  // shortcut: a repetição é lembrada só na memória deste processo; migrar para Redis se houver mais de uma réplica.
  const chaveUnica = String(req.headers["idempotency-key"] || "");
  const repetida = chaveUnica ? enviadas.get(`${partner.id}:${chaveUnica}`) : undefined;
  if (repetida && repetida.ate > Date.now()) {
    return res.json({ id: repetida.id, status: "sent" });
  }

  const whatsapp = await conexaoDaEmpresa(partner);
  if (whatsapp.status !== "CONNECTED") throw new AppError("ERR_CONNECTION_NOT_CONNECTED", 409);

  let wbot;
  try {
    wbot = getWbot(whatsapp.id);
  } catch {
    throw new AppError("ERR_CONNECTION_NOT_CONNECTED", 409);
  }

  const ticket = await createContact(whatsapp.id, whatsapp.companyId, numero, undefined, undefined, wbot);
  let idDaMensagem: string;

  if (media?.data) {
    const pasta = path.resolve(__dirname, "..", "..", "public", `company${whatsapp.companyId}`);
    fs.mkdirSync(pasta, { recursive: true });
    const nome = `${Date.now()}-${path.basename(String(media.filename || "arquivo"))}`;
    const caminho = path.join(pasta, nome);
    fs.writeFileSync(caminho, Buffer.from(String(media.data), "base64"));

    try {
      const arquivo = {
        fieldname: "medias",
        originalname: path.basename(String(media.filename || nome)),
        encoding: "7bit",
        mimetype: String(media.mimetype || "application/octet-stream"),
        destination: pasta,
        filename: nome,
        path: caminho,
        size: fs.statSync(caminho).size
      } as Express.Multer.File;

      const enviada = await SendWhatsAppMedia({
        body: `\u200e ${body}`,
        media: arquivo,
        ticket,
        isForwarded: false
      });
      await verifyMediaMessage(enviada, ticket, ticket.contact, null, false, false, wbot);
      idDaMensagem = enviada.key.id;
    } finally {
      if (fs.existsSync(caminho)) fs.unlinkSync(caminho);
    }
  } else {
    const enviada = await SendWhatsAppMessageAPI({
      body: `\u200e${String(body).trim()}`,
      whatsappId: whatsapp.id,
      contact: ticket.contact
    });
    await verifyMessage(enviada, ticket, ticket.contact);
    idDaMensagem = enviada.key.id;
  }

  if (chaveUnica) {
    enviadas.set(`${partner.id}:${chaveUnica}`, { id: idDaMensagem, ate: Date.now() + 10 * 60_000 });
  }

  return res.json({ id: idDaMensagem, status: "sent" });
};

export const mostrarMensagem = async (req: Request, res: Response): Promise<Response> => {
  const { partner } = req as ComParceiro;
  const whatsapp = await garantirConexao(partner);
  const mensagem = await Message.findOne({
    where: { wid: req.params.id, companyId: whatsapp.companyId }
  });
  if (!mensagem) throw new AppError("ERR_MESSAGE_NOT_FOUND", 404);

  const status = mensagem.ack >= 3 ? "read" : mensagem.ack === 2 ? "delivered" : "sent";
  return res.json({ id: mensagem.wid, status });
};

/* ---------- Página pública de conexão (QR Code) ---------- */

const empresaOuErro = async (token: string): Promise<PartnerCompany> => {
  const partner = await empresaDoLink(token);
  if (!partner) throw new AppError("ERR_LINK_EXPIRED", 404);
  return partner;
};

export const conexaoPublica = async (req: Request, res: Response): Promise<Response> => {
  const partner = await empresaOuErro(req.params.token);
  const whatsapp = await garantirConexao(partner);
  const company = await Company.findByPk(partner.companyId);

  return res.json({
    company: company?.name,
    status: statusDaConexao(whatsapp),
    phone: whatsapp.status === "CONNECTED" ? whatsapp.number || null : null,
    qrcode: whatsapp.status === "qrcode" ? whatsapp.qrcode : null
  });
};

export const iniciarConexaoPublica = async (req: Request, res: Response): Promise<Response> => {
  const partner = await empresaOuErro(req.params.token);
  const whatsapp = await garantirConexao(partner);
  await iniciarSessao(whatsapp);
  return res.json({ status: statusDaConexao(whatsapp) });
};

/* ---------- Painel do CRM (super usuário) ---------- */

export const painel = async (_req: Request, res: Response): Promise<Response> => {
  const vinculos = await PartnerCompany.findAll({
    order: [["id", "DESC"]],
    include: [{ model: Company, as: "company", attributes: ["id", "name"] }]
  });

  const empresas = await Promise.all(
    vinculos.map(async v => {
      const whatsapp = v.whatsappId ? await Whatsapp.findByPk(v.whatsappId) : null;
      return {
        id: v.id,
        companyId: v.companyId,
        externalId: v.externalId,
        name: v.company?.name,
        status: whatsapp ? statusDaConexao(whatsapp) : "disconnected",
        phone: whatsapp?.status === "CONNECTED" ? whatsapp.number || null : null,
        accessMode: v.accessMode,
        clientEmail: v.clientEmail,
        webhook: Boolean(v.webhookUrl),
        lastEventAt: v.lastEventAt,
        lastError: v.lastError,
        createdAt: v.createdAt,
        messagesMonth: await mensagensDoMes(v.whatsappId),
        connectionCompanyId: whatsapp?.companyId
      };
    })
  );

  return res.json({
    configured: Boolean(process.env.BOLSOOS_PARTNER_KEY),
    apiUrl: (process.env.BACKEND_URL || "").replace(/\/+$/, ""),
    loginUrl: (process.env.FRONTEND_URL || "").replace(/\/+$/, ""),
    companies: empresas
  });
};

const vinculoOuErro = async (id: string): Promise<PartnerCompany> => {
  const partner = await PartnerCompany.findByPk(id);
  if (!partner) throw new AppError("ERR_COMPANY_NOT_FOUND", 404);
  return partner;
};

export const painelLink = async (req: Request, res: Response): Promise<Response> => {
  const partner = await vinculoOuErro(req.params.id);
  if (partner.accessMode === "client") throw new AppError("ERR_CLIENT_OWNED", 403);
  await garantirConexao(partner);
  return res.json({ url: await criarLink(partner.companyId, 24) });
};

export const painelDesconectar = async (req: Request, res: Response): Promise<Response> => {
  const partner = await vinculoOuErro(req.params.id);
  if (partner.accessMode === "client") throw new AppError("ERR_CLIENT_OWNED", 403);
  await encerrarSessao(await garantirConexao(partner));
  return res.json({ ok: true });
};

/**
 * Ativa a empresa no CRM. "managed": a plataforma gerencia a conexao.
 * "client": o cliente ganha acesso proprio (e-mail + senha provisoria mostrada uma unica vez)
 * e a plataforma deixa de gerenciar.
 */
export const painelAtivar = async (req: Request, res: Response): Promise<Response> => {
  const partner = await vinculoOuErro(req.params.id);
  const mode = String(req.body?.mode || "");

  if (partner.accessMode === "client") {
    throw new AppError("ERR_ALREADY_CLIENT_OWNED", 409);
  }

  if (mode === "managed") {
    const company = await Company.findByPk(partner.companyId);
    await moverConexao(await garantirConexao(partner), req.user.companyId, `BolsoOS - ${company?.name || partner.externalId}`.slice(0, 60));
    await partner.update({ accessMode: "managed", activatedAt: partner.activatedAt || new Date() });
    return res.json({ accessMode: "managed" });
  }

  if (mode !== "client") throw new AppError("ERR_INVALID_MODE", 422);

  const email = String(req.body?.email || "").trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new AppError("ERR_INVALID_EMAIL", 422);

  const emUso = await User.findOne({ where: { email } });
  const admin = await User.findOne({ where: { companyId: partner.companyId, profile: "admin" }, order: [["id", "ASC"]] });
  if (!admin) throw new AppError("ERR_COMPANY_NOT_FOUND", 404);
  if (emUso && emUso.id !== admin.id) throw new AppError("ERR_EMAIL_ALREADY_EXISTS", 409);

  const senha = crypto.randomBytes(5).toString("hex");
  await moverConexao(await garantirConexao(partner), partner.companyId, "BolsoOS");
  await admin.update({ email, password: senha });
  await partner.update({ accessMode: "client", clientEmail: email, activatedAt: new Date() });

  return res.json({
    accessMode: "client",
    email,
    password: senha,
    loginUrl: (process.env.FRONTEND_URL || "").replace(/\/+$/, "")
  });
};
