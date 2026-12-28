import { Request, Response } from "express";
import moment from "moment";
import AppError from "../errors/AppError";
import User from "../models/User";
import DashboardOverviewService from "../services/ReportService/DashboardOverviewService";

const FORMAT = "YYYY-MM-DD";

export const overview = async (req: Request, res: Response): Promise<Response> => {
  const { companyId, id } = req.user;

  // Numeros da equipe inteira: so para quem ve o painel
  const user = await User.findOne({ where: { id, companyId } });
  if (!user || (user.profile !== "admin" && user.allowConnections !== "enabled")) {
    throw new AppError("ERR_NO_PERMISSION", 403);
  }

  const parse = (value: unknown) => moment(String(value || ""), FORMAT, true);
  const today = moment().utcOffset(-180).format(FORMAT);
  const to = parse(req.query.to).isValid() ? parse(req.query.to) : moment(today, FORMAT);
  const from = parse(req.query.from).isValid()
    ? parse(req.query.from)
    : to.clone().subtract(6, "days");

  const days = to.diff(from, "days") + 1;
  if (days < 1 || days > 366) {
    throw new AppError("Período inválido (máximo de 1 ano)", 400);
  }

  const data = await DashboardOverviewService({
    companyId,
    from: from.format(FORMAT),
    to: to.format(FORMAT),
    previousFrom: from.clone().subtract(days, "days").format(FORMAT),
    previousTo: from.clone().subtract(1, "days").format(FORMAT),
    queueId: Number(req.query.queueId) || null,
    userId: Number(req.query.userId) || null
  });

  return res.status(200).json(data);
};
