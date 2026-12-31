import { DownloadPendingMedia } from "../services/WbotServices/pendingMedia";
import { Router } from "express";
import multer from "multer";
import isAuth from "../middleware/isAuth";
import uploadConfig from "../config/upload";

import * as MessageController from "../controllers/MessageController";
import * as PixController from "../controllers/PixController";

const messageRoutes = Router();

const upload = multer(uploadConfig);

messageRoutes.get("/messages-mentions/:ticketId", isAuth, MessageController.groupMentions);
messageRoutes.get("/messages/:ticketId", isAuth, MessageController.index);
messageRoutes.post("/messages/:ticketId", isAuth, upload.array("medias"), MessageController.store);
messageRoutes.post("/messages-template/:ticketId", isAuth, upload.array("medias"), MessageController.storeTemplate);
messageRoutes.post("/message/transcribeAudio", isAuth, MessageController.transcribeAudioMessage);

// messageRoutes.post("/forwardmessage",isAuth,MessageController.forwardmessage);
messageRoutes.delete("/messages/:messageId", isAuth, MessageController.remove);
messageRoutes.post("/messages/edit/:messageId", isAuth, MessageController.edit);

messageRoutes.get("/messages-allMe", isAuth, MessageController.allMe);
messageRoutes.post('/message/forward', isAuth, MessageController.forwardMessage)

messageRoutes.get("/pix-key", isAuth, PixController.show);
messageRoutes.put("/pix-key", isAuth, PixController.update);
messageRoutes.post("/messages-pix/:ticketId", isAuth, PixController.send);

messageRoutes.post("/messages/:messageId/download-media", isAuth, async (req, res) => {
  await DownloadPendingMedia(req.params.messageId, req.user.companyId);
  return res.status(200).json({ ok: true });
});

export default messageRoutes;
