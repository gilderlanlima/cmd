import express from "express";
import isAuth from "../middleware/isAuth";
import * as StorageController from "../controllers/StorageController";

const storageRoutes = express.Router();

storageRoutes.get("/storage/usage", isAuth, StorageController.usage);
storageRoutes.get("/storage/files", isAuth, StorageController.index);
storageRoutes.get("/storage/download", isAuth, StorageController.download);
storageRoutes.post("/storage/delete", isAuth, StorageController.remove);

export default storageRoutes;
