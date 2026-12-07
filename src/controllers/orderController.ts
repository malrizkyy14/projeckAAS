import { Request, Response } from "express";
import { RowDataPacket, ResultSetHeader } from "mysql2";
import { db } from "../config/db";
import { AuthRequest } from "../types";

// POST /api/orders  -> memesan produk, stok otomatis berkurang
export const createOrder = async (req: Request, res: Response) => {
  const { product_id, quantity } = req.body ?? {};

  const errors: string[] = [];
  if (!product_id || isNaN(Number(product_id))) errors.push("product_id wajib diisi");
  if (!Number.isInteger(Number(quantity)) || Number(quantity) < 1) errors.push("Jumlah pesanan minimal 1");
  if (errors.length > 0) {
    res.status(400).json({ success: false, message: "Validasi gagal", errors });
    return;
  }

  const userId = (req as AuthRequest).user!.id;

  // Pakai transaksi supaya stok dan pesanan selalu konsisten
  const conn = await db.getConnection();
  try {
    await conn.beginTransaction();

    const [rows] = await conn.query<RowDataPacket[]>(
      "SELECT id, name, price, stock FROM products WHERE id = ? FOR UPDATE",
      [product_id]
    );
    if (rows.length === 0) {
      await conn.rollback();
      res.status(404).json({ success: false, message: "Produk tidak ditemukan" });
      return;
    }

    const product = rows[0];
    if (product.stock < Number(quantity)) {
      await conn.rollback();
      res.status(400).json({ success: false, message: `Stok tidak mencukupi, sisa stok ${product.stock}` });
      return;
    }

    const total = Number(product.price) * Number(quantity);
    await conn.query("UPDATE products SET stock = stock - ? WHERE id = ?", [quantity, product_id]);
    const [result] = await conn.query<ResultSetHeader>(
      "INSERT INTO orders (user_id, product_id, quantity, total_price) VALUES (?, ?, ?, ?)",
      [userId, product_id, quantity, total]
    );
    await conn.commit();

    res.status(201).json({
      success: true,
      message: "Produk telah dipesan",
      data: { id: result.insertId, product_id: product.id, product_name: product.name, quantity: Number(quantity), total_price: total },
    });
  } catch (error) {
    await conn.rollback();
    throw error;
  } finally {
    conn.release();
  }
};
