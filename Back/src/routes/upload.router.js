import { randomUUID } from "node:crypto";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { Router } from "express";
import multer from "multer";
import { uploadProductImage } from "../controllers/upload.controller.js";
import { authMiddleware } from "../middlewares/auth.middleware.js";
import { adminMiddleware } from "../middlewares/admin.middleware.js";

const router = Router();
const routeDirectory = path.dirname(fileURLToPath(import.meta.url));
const imageDirectory = path.resolve(routeDirectory, "../../../Front/public/imgs");
const acceptedImageTypes = new Map([
  ["image/jpeg", ".jpg"],
  ["image/png", ".png"],
  ["image/webp", ".webp"],
]);

const storage = multer.diskStorage({
  destination: imageDirectory,
  filename: (req, file, callback) => {
    callback(null, `product-${randomUUID()}${acceptedImageTypes.get(file.mimetype)}`);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 10 * 1024 * 1024 },
  fileFilter: (req, file, callback) => {
    if (!acceptedImageTypes.has(file.mimetype)) {
      return callback(new Error("Solo se permiten imágenes JPG, PNG o WebP"));
    }

    return callback(null, true);
  },
});

router.post("/product-image", authMiddleware, adminMiddleware, upload.single("image"), uploadProductImage);

router.use((error, req, res, next) => {
  if (error instanceof multer.MulterError) {
    return res.status(400).json({ message: "La imagen no puede superar 10 MB" });
  }

  if (error) {
    return res.status(400).json({ message: error.message || "No se pudo subir la imagen" });
  }

  return next();
});

export default router;
