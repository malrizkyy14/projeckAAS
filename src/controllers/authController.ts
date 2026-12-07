import { Request, Response } from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { RowDataPacket, ResultSetHeader } from "mysql2";
import { db } from "../config/db";
import { AuthRequest } from "../types";
// TODO: Implementasi Login & Register

export const register = async (req: Request, res: Response) => {
  const { name, email, password } = req.body ?? {};

  const errors: string[] = [];
  if (!name || typeof name !== "string" || name.trim().length < 3) errors.push("Nama minimal 3 karakter");
  if (!email || !/^\S+@\S+\.\S+$/.test(email)) errors.push("Format email tidak valid");
  if (!password || typeof password !== "string" || password.length < 6) errors.push("Password minimal 6 karakter");
  if (errors.length > 0) {
    res.status(400).json({ success: false, message: "Validasi gagal", errors });
    return;
  }

  const [exist] = await db.query<RowDataPacket[]>("SELECT id FROM users WHERE email = ?", [email]);
  if (exist.length > 0) {
    res.status(409).json({ success: false, message: "Email sudah terdaftar" });
    return;
  }

  const hash = await bcrypt.hash(password, 10);
  // Register publik selalu menjadi role "user"
  const [result] = await db.query<ResultSetHeader>(
    "INSERT INTO users (name, email, password, role) VALUES (?, ?, ?, 'user')",
    [name.trim(), email, hash]
  );

  res.status(201).json({
    success: true,
    message: "Register berhasil",
    data: { id: result.insertId, name: name.trim(), email, role: "user" },
  });
};

export const login = async (req: Request, res: Response) => {
  const { email, password } = req.body ?? {};

  if (!email || !password) {
    res.status(400).json({ success: false, message: "Email dan password wajib diisi" });
    return;
  }

  const [rows] = await db.query<RowDataPacket[]>("SELECT * FROM users WHERE email = ?", [email]);
  const user = rows[0];
  if (!user || !(await bcrypt.compare(password, user.password))) {
    res.status(401).json({ success: false, message: "Email atau password salah" });
    return;
  }

  const token = jwt.sign({ id: user.id, role: user.role }, process.env.JWT_SECRET as string, { expiresIn: "1d" });

  res.json({
    success: true,
    message: "Login berhasil",
    data: { token, user: { id: user.id, name: user.name, email: user.email, role: user.role } },
  });
};

export const me = async (req: Request, res: Response) => {
  const userId = (req as AuthRequest).user!.id;
  const [rows] = await db.query<RowDataPacket[]>(
    "SELECT id, name, email, role, created_at FROM users WHERE id = ?",
    [userId] 
  );
  if (rows.length === 0) {
    res.status(404).json({ success: false, message: "User tidak ditemukan" });
    return;
  }
  res.json({ success: true, message: "Data user", data: rows[0] });
};

