import { Router } from "express";
import {
  getProducts,
  getProductById,
  createProduct,
  updateProduct,
  deleteProduct,
} from "../controllers/productController";
import { auth, onlyAdmin } from "../middleware/auth";
import { upload } from "../middleware/upload";

const router = Router();

// Semua endpoint wajib login
router.use(auth);

router.get("/", getProducts);
router.get("/:id", getProductById);

// Hanya admin (gambar dikirim lewat field "image")
router.post("/", onlyAdmin, upload.single("image"), createProduct);
router.put("/:id", onlyAdmin, upload.single("image"), updateProduct);
router.delete("/:id", onlyAdmin, deleteProduct);

export default router;
