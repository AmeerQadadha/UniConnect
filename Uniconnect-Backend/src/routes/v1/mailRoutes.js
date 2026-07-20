import { Router } from "express";
import * as mailController from "../../controllers/mailController.js";
import { requireActiveAccount } from "../../middlewares/accountAccess.js";
import { requireUserContext, userContextFromHeader } from "../../middlewares/userContextFromHeader.js";
import { validate } from "../../middlewares/validate.js";
import { listMailQuery, messageIdParams, sendMailBody } from "../../validations/schemas.js";

const r = Router();

r.use(userContextFromHeader, requireUserContext, requireActiveAccount);

r.get("/recipients", mailController.getRecipients);
r.get("/unread-count", mailController.getUnreadCount);
r.get("/messages", validate({ query: listMailQuery }), mailController.getMessages);
r.get("/messages/:messageId", validate({ params: messageIdParams }), mailController.getMessage);
r.post("/messages", validate({ body: sendMailBody }), mailController.postMessage);
r.patch("/messages/:messageId/read", validate({ params: messageIdParams }), mailController.patchMessageRead);
r.patch("/messages/:messageId/star", validate({ params: messageIdParams }), mailController.patchMessageStar);
r.patch("/messages/:messageId/restore", validate({ params: messageIdParams }), mailController.patchMessageRestore);
r.delete("/messages/:messageId", validate({ params: messageIdParams }), mailController.deleteMessage);

export { r as mailRouter };
