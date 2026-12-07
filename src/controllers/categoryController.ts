import { Request, Response } from "express";
import { RowDataPacket, ResultSetHeader } from "mysql2";
import { db } from "../config/db";

const validate = (body: any): string[] => {
  const errors: string[] = [];
  if (!body.name || typeof body.name !== "string" || body.name.trim().length < 3) {
    errors.push("Nama kategori minimal 3 karakter");
  }
  return errors;
};

export const getCategories = async (req: Request, res: Response) => {
  const [rows] = await db.query<RowDataPacket[]>("SELECT * FROM categories ORDER BY name");
  res.json({ success: true, message: "Daftar kategori", data: rows });
};

export const getCategoryById = async (req: Request, res: Response) => {
  const [rows] = await db.query<RowDataPacket[]>("SELECT * FROM categories WHERE id = ?", [req.params.id]);
  if (rows.length === 0) {
    res.status(404).json({ success: false, message: "Kategori tidak ditemukan" });
    return;
  }
  res.json({ success: true, message: "Detail kategori", data: rows[0] });
};

export const createCategory = async (req: Request, res: Response) => {
  const body = req.body ?? {};
  const errors = validate(body);
  if (errors.length > 0) {
    res.status(400).json({ success: false, message: "Validasi gagal", errors });
    return;
  }

  const [exist] = await db.query<RowDataPacket[]>("SELECT id FROM categories WHERE name = ?", [body.name.trim()]);
  if (exist.length > 0) {
    res.status(409).json({ success: false, message: "Nama kategori sudah ada" });
    return;
  }

  const [result] = await db.query<ResultSetHeader>(
    "INSERT INTO categories (name, description) VALUES (?, ?)",
    [body.name.trim(), body.description ?? null]
  );
  res.status(201).json({
    success: true,
    message: "Kategori berhasil ditambahkan",
    data: { id: result.insertId, name: body.name.trim(), description: body.description ?? null },
  });
};

export const updateCategory = async (req: Request, res: Response) => {
  const body = req.body ?? {};
  const errors = validate(body);
  if (errors.length > 0) {
    res.status(400).json({ success: false, message: "Validasi gagal", errors });
    return;
  }

  const [dup] = await db.query<RowDataPacket[]>(
    "SELECT id FROM categories WHERE name = ? AND id <> ?",
    [body.name.trim(), req.params.id]
  );
  if (dup.length > 0) {
    res.status(409).json({ success: false, message: "Nama kategori sudah ada" });
    return;
  }

  const [result] = await db.query<ResultSetHeader>(
    "UPDATE categories SET name = ?, description = ? WHERE id = ?",
    [body.name.trim(), body.description ?? null, req.params.id]
  );
  if (result.affectedRows === 0) {
    res.status(404).json({ success: false, message: "Kategori tidak ditemukan" });
    return;
  }

  res.json({
    success: true,
    message: "Kategori berhasil diubah",
    data: { id: Number(req.params.id), name: body.name.trim(), description: body.description ?? null },
  });
};

export const deleteCategory = async (req: Request, res: Response) => {
  // Kategori yang masih dipakai produk tidak boleh dihapus (menjaga integritas data)
  const [used] = await db.query<RowDataPacket[]>("SELECT id FROM products WHERE category_id = ? LIMIT 1", [req.params.id]);
  if (used.length > 0) {
    res.status(409).json({ success: false, message: "Kategori masih dipakai oleh produk, tidak bisa dihapus" });
    return;
  }

  const [result] = await db.query<ResultSetHeader>("DELETE FROM categories WHERE id = ?", [req.params.id]);
  if (result.affectedRows === 0) {
    res.status(404).json({ success: false, message: "Kategori tidak ditemukan" });
    return;
  }

  res.json({ success: true, message: "Kategori berhasil dihapus" });
};
