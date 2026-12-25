import { Request, Response, NextFunction } from "express";
import AppError from "../errors/AppError";
import PartnerCompany from "../models/PartnerCompany";
import {
  chaveDoParceiroConfere,
  parceiroDaChave
} from "../services/PartnerServices/PartnerService";

const chaveDoCabecalho = (req: Request): string => {
  const [tipo, chave] = String(req.headers.authorization || "").split(" ");
  return tipo?.toLowerCase() === "bearer" ? chave || "" : "";
};

/** Chave do parceiro (BolsoOS): só cadastra empresas. */
export const partnerKeyAuth = (req: Request, _res: Response, next: NextFunction): void => {
  if (!chaveDoParceiroConfere(chaveDoCabecalho(req))) {
    throw new AppError("ERR_INVALID_API_KEY", 401);
  }
  next();
};

/** Chave da empresa: tudo o que é daquela empresa e de mais ninguém. */
export const companyKeyAuth = async (
  req: Request & { partner?: PartnerCompany },
  _res: Response,
  next: NextFunction
): Promise<void> => {
  const partner = await parceiroDaChave(chaveDoCabecalho(req));
  if (!partner) {
    throw new AppError("ERR_INVALID_API_KEY", 401);
  }
  req.partner = partner;
  next();
};
