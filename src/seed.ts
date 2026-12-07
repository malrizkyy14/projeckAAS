import bcrypt from "bcryptjs";
import { RowDataPacket } from "mysql2";
import { db } from "./config/db";

// Jalankan dengan: npm run seed
async function main() {
  const conn = await db.getConnection();
  try {
    await conn.beginTransaction();

    const users = [
      ["Admin Toko", "admin@umkm.com", "admin123", "admin"],
      ["Pembeli Uji", "user@umkm.com", "user123", "user"],
    ];
    for (const [name, email, password, role] of users) {
      const hash = await bcrypt.hash(password, 10);
      await conn.query(
        "INSERT INTO users (name, email, password, role) VALUES (?, ?, ?, ?) ON DUPLICATE KEY UPDATE name = VALUES(name), password = VALUES(password), role = VALUES(role)",
        [name, email, hash, role]
      );
    }

    const categoryNames = ["Makanan", "Minuman"];
    for (const name of categoryNames) {
      await conn.query("INSERT IGNORE INTO categories (name) VALUES (?)", [name]);
    }

    const [admin] = await conn.query<RowDataPacket[]>(
      "SELECT id FROM users WHERE email = 'admin@umkm.com'"
    );
    const [categories] = await conn.query<RowDataPacket[]>(
      "SELECT id, name FROM categories WHERE name IN (?, ?)",
      categoryNames
    );
    const categoryIds = new Map(categories.map((category) => [category.name, category.id]));

    const products = [
      { category: "Minuman", name: "Cappuccino", description: "Espresso dengan susu dan busa lembut", price: 28000, stock: 50 },
      { category: "Minuman", name: "Americano", description: "Espresso dengan air panas, rasa kuat dan segar", price: 22000, stock: 50 },
      { category: "Minuman", name: "Kopi Susu Gula Aren", description: "Kopi susu dingin dengan gula aren asli", price: 20000, stock: 60 },
      { category: "Minuman", name: "Dark Cappuccino", description: "Cappuccino dengan espresso ekstra, rasa lebih pekat", price: 30000, stock: 40 },
      { category: "Minuman", name: "Matcha Latte", description: "Teh hijau matcha dengan susu segar", price: 28000, stock: 30 },
      { category: "Minuman", name: "Cokelat Panas", description: "Cokelat hangat dengan taburan cokelat serut", price: 25000, stock: 30 },
      { category: "Makanan", name: "Croissant", description: "Croissant mentega renyah, cocok teman ngopi", price: 18000, stock: 25 },
      { category: "Makanan", name: "Roti Bakar Cokelat", description: "Roti panggang dengan isian cokelat", price: 20000, stock: 25 },
    ];
    const productNames = products.map((product) => product.name);
    const placeholders = productNames.map(() => "?").join(", ");

    const [orderedLegacyProducts] = await conn.query<RowDataPacket[]>(
      `SELECT p.name, COUNT(o.id) AS order_count
       FROM products p
       JOIN orders o ON o.product_id = p.id
       WHERE p.name NOT IN (${placeholders})
       GROUP BY p.name`,
      productNames
    );
    if (orderedLegacyProducts.length > 0) {
      throw new Error(
        `Katalog lama tidak dapat dihapus karena masih memiliki pesanan: ${orderedLegacyProducts.map((product) => product.name).join(", ")}`
      );
    }

    await conn.query(
      `DELETE FROM products WHERE name NOT IN (${placeholders})`,
      productNames
    );

    for (const product of products) {
      const categoryId = categoryIds.get(product.category);
      if (categoryId === undefined) {
        throw new Error(`Kategori ${product.category} tidak ditemukan`);
      }

      const [existing] = await conn.query<RowDataPacket[]>(
        "SELECT id FROM products WHERE name = ? LIMIT 1",
        [product.name]
      );
      if (existing.length > 0) {
        await conn.query(
          "UPDATE products SET category_id = ?, created_by = ?, description = ?, price = ?, stock = ? WHERE id = ?",
          [categoryId, admin[0].id, product.description, product.price, product.stock, existing[0].id]
        );
      } else {
        await conn.query(
          "INSERT INTO products (category_id, created_by, name, description, price, stock) VALUES (?, ?, ?, ?, ?, ?)",
          [categoryId, admin[0].id, product.name, product.description, product.price, product.stock]
        );
      }
    }

    await conn.query("DELETE FROM categories WHERE name NOT IN (?, ?)", categoryNames);
    await conn.commit();
    console.log("Seed selesai. Katalog coffee shop berisi 8 produk dalam kategori Makanan dan Minuman.");
    console.log("Akun uji: admin@umkm.com / admin123 dan user@umkm.com / user123");
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
    await db.end();
  }
}

main().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
