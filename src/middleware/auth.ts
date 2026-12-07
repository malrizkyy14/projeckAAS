import { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";
import { AuthRequest } from "../types";

// Autentikasi: cek token login
export const auth = (req: Request, res: Response, next: NextFunction) => {
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    res.status(500).json({ success: false, message: "Kesalahan konfigurasi autentikasi server" });
    return;
  }

  const header = req.headers.authorization;
  if (!header || !header.startsWith("Bearer ")) {
    res.status(401).json({ success: false, message: "Token tidak ditemukan, silakan login" });
    return;
  }

  try {
    const token = header.slice("Bearer ".length).trim();
    const payload = jwt.verify(token, secret);
    if (
      typeof payload !== "object" ||
      payload === null ||
      !Number.isInteger(payload.id) ||
      typeof payload.role !== "string"
    ) {
      res.status(401).json({ success: false, message: "Token tidak valid atau sudah kadaluarsa" });
      return;
    }

    (req as AuthRequest).user = { id: payload.id, role: payload.role };
    next();
  } catch (error) {
    res.status(401).json({ success: false, message: "Token tidak valid atau sudah kadaluarsa" });
  }
};

// Otorisasi: hanya role admin
export const onlyAdmin = (req: Request, res: Response, next: NextFunction) => {
  if ((req as AuthRequest).user?.role !== "admin") {
    res.status(403).json({ success: false, message: "Akses ditolak, hanya admin yang boleh" });
    return;
  }
  next();
};
