import { Router } from "express";
import * as notificationController from "../../controllers/notificationController.js";
import { requireActiveAccount } from "../../middlewares/accountAccess.js";
import { requireUserContext, userContextFromHeader } from "../../middlewares/userContextFromHeader.js";
import { validate } from "../../middlewares/validate.js";
import { listNotificationsQuery, notificationIdParams } from "../../validations/schemas.js";

const r = Router();

r.use(userContextFromHeader, requireUserContext, requireActiveAccount);

r.get("/", validate({ query: listNotificationsQuery }), notificationController.getNotifications);
r.get("/unread-count", notificationController.getUnreadCount);
r.patch("/read-all", notificationController.patchAllRead);
r.patch("/:notificationId/read", validate({ params: notificationIdParams }), notificationController.patchNotificationRead);

export { r as notificationRouter };
