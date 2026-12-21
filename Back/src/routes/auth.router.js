import {Router } from "express";
import { changePassword, deleteAccount, login, register, updateContactDetails } from "../controllers/auth.controller.js";
import { authMiddleware } from "../middlewares/auth.middleware.js";

const router = Router();

router.post("/register", register);
router.post("/login", login);
router.put("/contact", authMiddleware, updateContactDetails);
router.put("/password", authMiddleware, changePassword);
router.delete("/account", authMiddleware, deleteAccount);

export default router;
