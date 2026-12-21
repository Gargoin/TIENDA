import { Router } from "express";
import { createGuestRequest, createRequest, deleteRequest, getGuestRequestQuote, getRequestQuote, getRequests } from "../controllers/request.controller.js";
import { authMiddleware } from "../middlewares/auth.middleware.js";
import { adminMiddleware } from "../middlewares/admin.middleware.js";

const router = Router();
router.get("/quote", authMiddleware, getRequestQuote);
router.get("/", authMiddleware, adminMiddleware, getRequests);
router.delete("/:id", authMiddleware, adminMiddleware, deleteRequest);
router.post("/", authMiddleware, createRequest);
router.post("/guest/quote", getGuestRequestQuote);
router.post("/guest", createGuestRequest);
export default router;
