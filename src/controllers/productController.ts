import { Request, Response } from "express";
import { RowDataPacket, ResultSetHeader } from "mysql2";
import { db } from "../config/db";
import { uploadToCloudinary, deleteImage } from "../middleware/upload";
import { AuthRequest } from "../types";

const SELECT_PRODUCT = `
  SELECT p.id, p.category_id, c.name AS category_name, p.name, p.description,
         p.price, p.stock, p.image, p.created_at, p.updated_at
  FROM products p
  JOIN categories c ON c.id = p.category_id`;

// Kolom image berisi URL Cloudinary, kita kirim sebagai image_url
const formatProduct = (row: any) => {
  const { image, ...rest } = row;
  return { ...rest, price: Number(row.price), image_url: image ?? null };
};

const validate = async (body: any): Promise<string[]> => {
  const errors: string[] = [];
  if (!body.name || typeof body.name !== "string" || body.name.trim().length < 3) {
    errors.push("Nama produk minimal 3 karakter");
  }
  if (body.price === undefined || body.price === "" || isNaN(Number(body.price)) || Number(body.price) < 0) {
    errors.push("Harga harus berupa angka dan tidak boleh negatif");
  }
  if (body.stock === undefined || body.stock === "" || !Number.isInteger(Number(body.stock)) || Number(body.stock) < 0) {
    errors.push("Stok harus berupa bilangan bulat dan tidak boleh negatif");
  }
  if (!body.category_id || isNaN(Number(body.category_id))) {
    errors.push("category_id wajib diisi");
  } else {
    const [cat] = await db.query<RowDataPacket[]>("SELECT id FROM categories WHERE id = ?", [body.category_id]);
    if (cat.length === 0) errors.push("Kategori tidak ditemukan");
  }
  return errors;
};

// GET /api/products?search=&category_id=
export const getProducts = async (req: Request, res: Response) => {
  const { search, category_id } = req.query;
  const where: string[] = [];
  const params: any[] = [];

  if (search) {
    where.push("p.name LIKE ?");
    params.push(`%${search}%`);
  }
  if (category_id) {
    where.push("p.category_id = ?");
    params.push(category_id);
  }

  const sql = SELECT_PRODUCT + (where.length ? " WHERE " + where.join(" AND ") : "") + " ORDER BY p.id DESC";
  const [rows] = await db.query<RowDataPacket[]>(sql, params);
  res.json({ success: true, message: "Daftar produk", data: rows.map((r) => formatProduct(r)) });
};

export const getProductById = async (req: Request, res: Response) => {
  const [rows] = await db.query<RowDataPacket[]>(SELECT_PRODUCT + " WHERE p.id = ?", [req.params.id]);
  if (rows.length === 0) {
    res.status(404).json({ success: false, message: "Produk tidak ditemukan" });
    return;
  }
  res.json({ success: true, message: "Detail produk", data: formatProduct(rows[0]) });
};

export const createProduct = async (req: Request, res: Response) => {
  const body = req.body ?? {};
  const errors = await validate(body);
  if (errors.length > 0) {
    res.status(400).json({ success: false, message: "Validasi gagal", errors });
    return;
  }

  const userId = (req as AuthRequest).user!.id;
  // Upload ke Cloudinary (kalau ada gambar)
  const image = req.file ? await uploadToCloudinary(req.file.buffer) : null;
  const [result] = await db.query<ResultSetHeader>(
    `INSERT INTO products (category_id, created_by, name, description, price, stock, image)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [body.category_id, userId, body.name.trim(), body.description ?? null, body.price, body.stock, image]
  );

  const [rows] = await db.query<RowDataPacket[]>(SELECT_PRODUCT + " WHERE p.id = ?", [result.insertId]);
  res.status(201).json({ success: true, message: "Produk berhasil ditambahkan", data: formatProduct(rows[0]) });
};

export const updateProduct = async (req: Request, res: Response) => {
  const body = req.body ?? {};

  const [old] = await db.query<RowDataPacket[]>("SELECT * FROM products WHERE id = ?", [req.params.id]);
  if (old.length === 0) {
    res.status(404).json({ success: false, message: "Produk tidak ditemukan" });
    return;
  }

  const errors = await validate(body);
  if (errors.length > 0) {
    res.status(400).json({ success: false, message: "Validasi gagal", errors });
    return;
  }

  // Kalau ada gambar baru, pakai yang baru dan hapus yang lama
  let image = old[0].image;
  if (req.file) {
    const newUrl = await uploadToCloudinary(req.file.buffer);
    await deleteImage(old[0].image);
    image = newUrl;
  }

  await db.query(
    `UPDATE products SET category_id = ?, name = ?, description = ?, price = ?, stock = ?, image = ?
     WHERE id = ?`,
    [body.category_id, body.name.trim(), body.description ?? null, body.price, body.stock, image, req.params.id]
  );

  const [rows] = await db.query<RowDataPacket[]>(SELECT_PRODUCT + " WHERE p.id = ?", [req.params.id]);
  res.json({ success: true, message: "Produk berhasil diubah", data: formatProduct(rows[0]) });
};

export const deleteProduct = async (req: Request, res: Response) => {
  const [rows] = await db.query<RowDataPacket[]>("SELECT image FROM products WHERE id = ?", [req.params.id]);
  if (rows.length === 0) {
    res.status(404).json({ success: false, message: "Produk tidak ditemukan" });
    return;
  }

  // Produk yang pernah dipesan tidak boleh dihapus (menjaga data pesanan)
  const [ordered] = await db.query<RowDataPacket[]>("SELECT id FROM orders WHERE product_id = ? LIMIT 1", [req.params.id]);
  if (ordered.length > 0) {
    res.status(409).json({ success: false, message: "Produk sudah pernah dipesan, tidak bisa dihapus" });
    return;
  }

  await db.query("DELETE FROM products WHERE id = ?", [req.params.id]);
  await deleteImage(rows[0].image);

  res.json({ success: true, message: "Produk berhasil dihapus" });
};
