import path from "path";
import { Request, Response } from "express";
import AppError from "../errors/AppError";
import Company from "../models/Company";
import { deleteFiles, listFiles, resolveFile } from "../services/StorageService/storage";

const onlyAdmin = (req: Request): void => {
  if (req.user.profile !== "admin") throw new AppError("ERR_NO_PERMISSION", 403);
};

export const usage = async (req: Request, res: Response): Promise<Response> => {
  const { companyId } = req.user;
  const [files, company] = await Promise.all([
    listFiles(companyId),
    Company.findByPk(companyId, { attributes: ["id", "storageLimitMb"] })
  ]);

  return res.json({
    used: files.reduce((total, file) => total + file.size, 0),
    limit: (company?.storageLimitMb || 1024) * 1024 * 1024
  });
};

export const index = async (req: Request, res: Response): Promise<Response> => {
  onlyAdmin(req);
  const { kind, search, order } = req.query as Record<string, string>;
  const page = Math.max(1, Number(req.query.page) || 1);
  const pageSize = 50;

  const all = await listFiles(req.user.companyId);
  const term = (search || "").toLowerCase();
  const filtered = all
    .filter(file => (!kind || file.kind === kind) && (!term || file.name.toLowerCase().includes(term)))
    .sort((a, b) => (order === "recent" ? b.modifiedAt.getTime() - a.modifiedAt.getTime() : b.size - a.size));

  const totals = all.reduce((sum, file) => ({ ...sum, [file.kind]: (sum[file.kind] || 0) + file.size }), {} as Record<string, number>);

  return res.json({
    files: filtered.slice((page - 1) * pageSize, page * pageSize),
    count: filtered.length,
    pageSize,
    totals
  });
};

export const download = async (req: Request, res: Response): Promise<void> => {
  onlyAdmin(req);
  const full = await resolveFile(req.user.companyId, String(req.query.path || ""));
  res.download(full, path.basename(full));
};

export const remove = async (req: Request, res: Response): Promise<Response> => {
  onlyAdmin(req);
  const { paths } = req.body;
  if (!Array.isArray(paths) || paths.length === 0 || paths.length > 500) throw new AppError("ERR_INVALID_FILES", 400);

  return res.json({ deleted: await deleteFiles(req.user.companyId, paths.map(String)) });
};
