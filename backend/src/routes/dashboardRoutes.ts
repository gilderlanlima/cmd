import express from "express";
import isAuth from "../middleware/isAuth";

import * as DashboardController from "../controllers/DashbardController";
import * as OverviewController from "../controllers/DashboardOverviewController";

const routes = express.Router();

routes.get("/dashboard", isAuth, DashboardController.index);
routes.get("/dashboard/ticketsUsers", isAuth, DashboardController.reportsUsers);
routes.get("/dashboard/ticketsDay", isAuth, DashboardController.reportsDay);
routes.get("/dashboard/moments",isAuth, DashboardController.DashTicketsQueues);

routes.get("/dashboard/overview", isAuth, OverviewController.overview);

export default routes;
