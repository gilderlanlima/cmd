import { Request, Response } from "express";
import AppError from "../errors/AppError";
import Whatsapp from "../models/Whatsapp";
import {
  avaliarAtendimento,
  conexaoDoToken,
  gerarTokenDoCanal,
  atualizarDadosDoVisitante,
  limitarTaxa,
  mensagensDoVisitante,
  receberDoVisitante,
  validarVisitante
} from "../services/WebchatServices/WebchatService";
import { widgetScript } from "../services/WebchatServices/widgetScript";

const baseDaApi = (): string => (process.env.BACKEND_URL || "").replace(/\/+$/, "");

/* ---------- Publico (site do cliente) ---------- */

export const widget = async (req: Request, res: Response): Promise<Response> => {
  res.set("Content-Type", "application/javascript; charset=utf-8");
  res.set("Cache-Control", "public, max-age=300");
  return res.send(widgetScript);
};

export const config = async (req: Request, res: Response): Promise<Response> => {
  const whatsapp = await conexaoDoToken(req.params.token);
  return res.json({
    title: whatsapp.name,
    greeting: whatsapp.greetingMessage || "Olá! Como podemos ajudar?",
    color: whatsapp.color || "#0B5FFF"
  });
};

export const enviar = async (req: Request, res: Response): Promise<Response> => {
  const whatsapp = await conexaoDoToken(req.params.token);
  limitarTaxa(`${req.ip}:${whatsapp.id}`);
  const visitorId = validarVisitante(req.body?.visitorId);
  const { id, ticketId } = await receberDoVisitante(
    whatsapp,
    visitorId,
    { name: req.body?.name, phone: req.body?.phone, company: req.body?.company, email: req.body?.email },
    req.body?.body
  );
  return res.json({ id, ticketId });
};

export const listar = async (req: Request, res: Response): Promise<Response> => {
  const whatsapp = await conexaoDoToken(req.params.token);
  limitarTaxa(`get:${req.ip}:${whatsapp.id}`, 120);
  const visitorId = validarVisitante(req.query.visitorId);
  const depoisDe = Number(req.query.after) || 0;
  if (req.query.name || req.query.company || req.query.phone || req.query.email) {
    await atualizarDadosDoVisitante(whatsapp, visitorId, {
      name: String(req.query.name || ""),
      phone: String(req.query.phone || ""),
      company: String(req.query.company || ""),
      email: String(req.query.email || "")
    }).catch(() => undefined);
  }
  return res.json({ messages: await mensagensDoVisitante(whatsapp, visitorId, depoisDe) });
};

export const avaliar = async (req: Request, res: Response): Promise<Response> => {
  const whatsapp = await conexaoDoToken(req.params.token);
  limitarTaxa(`rate:${req.ip}:${whatsapp.id}`, 10);
  const visitorId = validarVisitante(req.body?.visitorId);
  await avaliarAtendimento(whatsapp, visitorId, Number(req.body?.ticketId), Number(req.body?.rating));
  return res.json({ ok: true });
};

/* ---------- Painel (atendente logado) ---------- */

export const codigoDeInstalacao = async (req: Request, res: Response): Promise<Response> => {
  const { companyId } = req.user;
  const whatsapp = await Whatsapp.findOne({
    where: { id: req.params.whatsappId, companyId, channel: "webchat" }
  });
  if (!whatsapp) throw new AppError("ERR_WAPP_NOT_FOUND", 404);

  if (!whatsapp.token || whatsapp.status !== "CONNECTED") {
    await whatsapp.update({ token: whatsapp.token || gerarTokenDoCanal(), status: "CONNECTED" });
  }

  const snippet = `<script src="${baseDaApi()}/webchat/widget.js?token=${whatsapp.token}" async></script>`;
  return res.json({ snippet });
};
