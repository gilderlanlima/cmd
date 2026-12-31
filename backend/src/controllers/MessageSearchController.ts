import { Request, Response } from "express";
import { col, fn, Op, where } from "sequelize";
import Contact from "../models/Contact";
import Message from "../models/Message";
import Queue from "../models/Queue";
import Ticket from "../models/Ticket";
import User from "../models/User";

const PAGE_SIZE = 30;

export const index = async (req: Request, res: Response): Promise<Response> => {
  const { companyId, profile, id } = req.user;
  const term = String(req.query.q || "").trim();
  const page = Math.max(1, Number(req.query.page) || 1);
  if (term.length < 3) return res.json({ messages: [], hasMore: false });

  const user = await User.findByPk(id, { include: [{ model: Queue, as: "queues", attributes: ["id"] }] });

  // Quem não é administrador só busca nos próprios atendimentos e nos das suas filas.
  const visible =
    profile === "admin" || user?.super
      ? {}
      : { [Op.or]: [{ userId: id }, { queueId: (user?.queues || []).map(queue => queue.id) }] };

  const like = `%${term.toLowerCase().replace(/[\\%_]/g, "\\$&")}%`;
  const found = await Message.findAll({
    where: {
      companyId,
      isDeleted: false,
      [Op.and]: [where(fn("LOWER", fn("unaccent", col("Message.body"))), { [Op.like]: fn("unaccent", like) } as any)]
    },
    attributes: ["id", "body", "fromMe", "createdAt", "ticketId"],
    include: [
      {
        model: Ticket,
        as: "ticket",
        required: true,
        attributes: ["id", "uuid", "status"],
        where: { companyId, ...visible },
        include: [{ model: Contact, as: "contact", attributes: ["id", "name", "number"] }]
      }
    ],
    order: [["createdAt", "DESC"]],
    limit: PAGE_SIZE + 1,
    offset: (page - 1) * PAGE_SIZE
  });

  return res.json({ messages: found.slice(0, PAGE_SIZE), hasMore: found.length > PAGE_SIZE });
};
