import express from "express";
import multer from "multer";
import isAuth from "../middleware/isAuth";
import * as CatalogController from "../controllers/CatalogController";
import * as MessageSearchController from "../controllers/MessageSearchController";

const catalogRoutes = express.Router();
const photo = multer({ storage: multer.memoryStorage(), limits: { fileSize: 5 * 1024 * 1024 } }).single("image");

catalogRoutes.get("/catalog", isAuth, CatalogController.index);
catalogRoutes.post("/catalog", isAuth, photo, CatalogController.save);
catalogRoutes.put("/catalog/:id", isAuth, photo, CatalogController.save);
catalogRoutes.delete("/catalog/:id", isAuth, CatalogController.remove);
catalogRoutes.post("/catalog/:id/send/:ticketId", isAuth, CatalogController.send);
catalogRoutes.get("/messages-search", isAuth, MessageSearchController.index);

export default catalogRoutes;
