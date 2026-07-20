import { Router } from "express";
import { adminRouter } from "./adminRoutes.js";
import { accountAccessRouter } from "./accountAccessRoutes.js";
import { applicationRouter } from "./applicationRoutes.js";
import { authRouter } from "./authRoutes.js";
import { companyRouter } from "./companyRoutes.js";
import { coordinatorRouter } from "./coordinatorRoutes.js";
import { internRouter } from "./internRoutes.js";
import { internshipRouter } from "./internshipRoutes.js";
import { studentRouter } from "./studentRoutes.js";
import { universityRouter } from "./universityRoutes.js";
import { mailRouter } from "./mailRoutes.js";
import { notificationRouter } from "./notificationRoutes.js";
import { supportRouter } from "./supportRoutes.js";

const v1 = Router();

v1.use("/auth", authRouter);
v1.use("/account-access", accountAccessRouter);
v1.use("/admin", adminRouter);
v1.use("/universities", universityRouter);
v1.use("/internships", internshipRouter);
v1.use("/students", studentRouter);
v1.use("/companies", companyRouter);
v1.use("/applications", applicationRouter);
v1.use("/intern", internRouter);
v1.use("/coordinator", coordinatorRouter);
v1.use("/mail", mailRouter);
v1.use("/notifications", notificationRouter);
v1.use("/support", supportRouter);

export { v1 as v1Router };
