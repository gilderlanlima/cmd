import express from "express";
import isAuth from "../middleware/isAuth";
import isSuper from "../middleware/isSuper";
import { companyKeyAuth, partnerKeyAuth } from "../middleware/partnerAuth";
import * as PartnerController from "../controllers/PartnerController";

const partnerRoutes = express.Router();

// Chave do parceiro (BolsoOS)
partnerRoutes.put("/partner/v1/companies/:externalId", partnerKeyAuth, PartnerController.cadastrarEmpresa);
partnerRoutes.post("/partner/v1/companies/:externalId/credentials/rotate", partnerKeyAuth, PartnerController.girarChaveDaEmpresa);

// Chave da empresa
partnerRoutes.get("/messaging/v1/company", companyKeyAuth, PartnerController.empresa);
partnerRoutes.get("/messaging/v1/connections", companyKeyAuth, PartnerController.listarConexoes);
partnerRoutes.post("/messaging/v1/connections", companyKeyAuth, PartnerController.criarConexao);
partnerRoutes.get("/messaging/v1/connections/:id", companyKeyAuth, PartnerController.mostrarConexao);
partnerRoutes.post("/messaging/v1/connections/:id/start", companyKeyAuth, PartnerController.iniciarConexao);
partnerRoutes.post("/messaging/v1/connections/:id/disconnect", companyKeyAuth, PartnerController.desconectarConexao);
partnerRoutes.post("/messaging/v1/connections/:id/links", companyKeyAuth, PartnerController.gerarLinkDeConexao);
partnerRoutes.post("/messaging/v1/webhooks", companyKeyAuth, PartnerController.registrarWebhook);
partnerRoutes.post("/messaging/v1/messages", companyKeyAuth, PartnerController.enviarMensagem);
partnerRoutes.get("/messaging/v1/messages/:id", companyKeyAuth, PartnerController.mostrarMensagem);

// Página pública de conexão: o token do link é a única credencial
partnerRoutes.get("/partner/public/:token", PartnerController.conexaoPublica);
partnerRoutes.post("/partner/public/:token/start", PartnerController.iniciarConexaoPublica);

// Painel do CRM
partnerRoutes.get("/bolsoos/painel", isAuth, isSuper, PartnerController.painel);
partnerRoutes.post("/bolsoos/painel/:id/link", isAuth, isSuper, PartnerController.painelLink);
partnerRoutes.post("/bolsoos/painel/:id/ativar", isAuth, isSuper, PartnerController.painelAtivar);
partnerRoutes.post("/bolsoos/painel/:id/desconectar", isAuth, isSuper, PartnerController.painelDesconectar);

export default partnerRoutes;
