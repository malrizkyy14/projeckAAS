import { Router } from "express";
import { createOrder } from "../controllers/orderController";
import { auth } from "../middleware/auth";

const router = Router();

// Semua user yang login boleh memesan
router.post("/", auth, createOrder);

export default router;
