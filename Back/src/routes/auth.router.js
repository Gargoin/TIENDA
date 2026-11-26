import {Router } from "express";
import { login, register, updateContactDetails } from "../controllers/auth.controller.js";
import { authMiddleware } from "../middlewares/auth.middleware.js";

const router = Router();

router.post("/register", register);
router.post("/login", login);
router.put("/contact", authMiddleware, updateContactDetails);

export default router;
