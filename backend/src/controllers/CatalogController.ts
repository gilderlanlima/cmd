import fs from "fs";
import path from "path";
import { Request, Response } from "express";

import AppError from "../errors/AppError";
import CatalogProduct from "../models/CatalogProduct";
import Contact from "../models/Contact";
import GetTicketWbot from "../helpers/GetTicketWbot";
import SetTicketMessagesAsRead from "../helpers/SetTicketMessagesAsRead";
import { buildCompanyPublicUrl } from "../utils/buildBackendUrl";
import ShowTicketService from "../services/TicketServices/ShowTicketService";
import { getJidOf } from "../services/WbotServices/getJidOf";
import { verifyMediaMessage, verifyMessage } from "../services/WbotServices/wbotMessageListener";
import { companyFolder, forgetStorageCache } from "../services/StorageService/storage";

const EXTENSIONS: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" };

const toJson = (product: CatalogProduct) => ({
  id: product.id,
  name: product.name,
  price: Number(product.price),
  description: product.description || "",
  imageUrl: product.imagePath ? buildCompanyPublicUrl(product.companyId, product.imagePath) : null
});

const onlyAdmin = (req: Request): void => {
  if (req.user.profile !== "admin") throw new AppError("ERR_NO_PERMISSION", 403);
};

const find = async (req: Request): Promise<CatalogProduct> => {
  const product = await CatalogProduct.findOne({ where: { id: req.params.id, companyId: req.user.companyId } });
  if (!product) throw new AppError("Produto não encontrado.", 404);
  return product;
};

const removeImage = async (companyId: number, imagePath?: string): Promise<void> => {
  if (imagePath) await fs.promises.unlink(path.join(companyFolder(companyId), imagePath)).catch(() => {});
};

export const index = async (req: Request, res: Response): Promise<Response> => {
  const products = await CatalogProduct.findAll({ where: { companyId: req.user.companyId }, order: [["name", "ASC"]] });
  return res.json(products.map(toJson));
};

export const save = async (req: Request, res: Response): Promise<Response> => {
  onlyAdmin(req);
  const { companyId } = req.user;
  const product = req.params.id ? await find(req) : null;

  const name = String(req.body.name || "").trim();
  const price = Number(String(req.body.price || "0").replace(",", "."));
  const description = String(req.body.description || "").trim().slice(0, 1000);
  if (!name || name.length > 120) throw new AppError("Informe o nome do produto.", 400);
  if (!Number.isFinite(price) || price < 0) throw new AppError("Preço inválido.", 400);

  let imagePath = product?.imagePath || null;
  const file = req.file;
  if (file) {
    const extension = EXTENSIONS[file.mimetype];
    if (!extension) throw new AppError("Envie a foto em JPG, PNG ou WEBP.", 400);
    const folder = path.join(companyFolder(companyId), "catalogo");
    await fs.promises.mkdir(folder, { recursive: true });
    await removeImage(companyId, imagePath);
    imagePath = `catalogo/${Date.now()}.${extension}`;
    await fs.promises.writeFile(path.join(companyFolder(companyId), imagePath), file.buffer);
    forgetStorageCache(companyId);
  }

  const data = { companyId, name, price, description, imagePath };
  const saved = product ? await product.update(data) : await CatalogProduct.create(data as any);

  return res.json(toJson(saved));
};

export const remove = async (req: Request, res: Response): Promise<Response> => {
  onlyAdmin(req);
  const product = await find(req);
  await removeImage(product.companyId, product.imagePath);
  await product.destroy();
  forgetStorageCache(req.user.companyId);
  return res.json({ ok: true });
};

export const send = async (req: Request, res: Response): Promise<Response> => {
  const { companyId } = req.user;
  const product = await find(req);
  const ticket = await ShowTicketService(req.params.ticketId, companyId);
  if (ticket.channel !== "whatsapp") throw new AppError("O catálogo só pode ser enviado em conversas do WhatsApp.", 400);

  const contact = await Contact.findByPk(ticket.contactId);
  if (!contact) throw new AppError("Contato do ticket não encontrado", 404);

  const price = Number(product.price).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
  const text = [`*${product.name}*`, Number(product.price) > 0 ? price : "", product.description || ""]
    .filter(Boolean)
    .join("\n");

  const wbot: any = await GetTicketWbot(ticket);
  const jid = getJidOf(ticket.isGroup ? `${contact.number}@g.us` : contact);
  const image = product.imagePath
    ? await fs.promises.readFile(path.join(companyFolder(companyId), product.imagePath)).catch(() => null)
    : null;

  const sent = await wbot.sendMessage(jid, image ? { image, caption: text } : { text });
  if (image) {
    await verifyMediaMessage(sent, ticket, contact, undefined, false, false, wbot);
  } else {
    await verifyMessage(sent, ticket, contact);
  }
  SetTicketMessagesAsRead(ticket);

  return res.json({ ok: true });
};
