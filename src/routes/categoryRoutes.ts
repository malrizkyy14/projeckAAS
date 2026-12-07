import { Router } from "express";
import {
  getCategories,
  getCategoryById,
  createCategory,
  updateCategory,
  deleteCategory,
} from "../controllers/categoryController";
import { auth, onlyAdmin } from "../middleware/auth";

const router = Router();

// Semua endpoint wajib login
router.use(auth);

router.get("/", getCategories);
router.get("/:id", getCategoryById);

// Hanya admin
router.post("/", onlyAdmin, createCategory);
router.put("/:id", onlyAdmin, updateCategory);
router.delete("/:id", onlyAdmin, deleteCategory);

export default router;
