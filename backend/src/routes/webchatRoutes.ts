import express from "express";
import cors from "cors";
import isAuth from "../middleware/isAuth";
import * as WebchatController from "../controllers/WebchatController";

// Publico: o widget roda no site do cliente, de qualquer origem. Montado antes do CORS global.
export const webchatPublicRoutes = express.Router();
webchatPublicRoutes.use(cors({ origin: true, credentials: false }));
webchatPublicRoutes.get("/widget.js", WebchatController.widget);
webchatPublicRoutes.get("/:token/config", WebchatController.config);
webchatPublicRoutes.post("/:token/messages", WebchatController.enviar);
webchatPublicRoutes.get("/:token/messages", WebchatController.listar);
webchatPublicRoutes.post("/:token/rating", WebchatController.avaliar);

export const webchatAdminRoutes = express.Router();
webchatAdminRoutes.get("/whatsapp/:whatsappId/webchat-code", isAuth, WebchatController.codigoDeInstalacao);
