import "dotenv/config";
import express, { Request, Response, NextFunction } from "express";
import cors from "cors";
import multer from "multer";
import authRoutes from "./routes/authRoutes";
import categoryRoutes from "./routes/categoryRoutes";
import productRoutes from "./routes/productRoutes";
import orderRoutes from "./routes/orderRoutes";

const app = express();

app.use(cors());
app.use(express.json());

app.get("/", (req: Request, res: Response) => {
  res.json({ success: true, message: "API Toko UMKM berjalan" });
});

app.use("/api/auth", authRoutes);
app.use("/api/categories", categoryRoutes);
app.use("/api/products", productRoutes);
app.use("/api/orders", orderRoutes);

// Endpoint tidak ditemukan
app.use((req: Request, res: Response) => {
  res.status(404).json({ success: false, message: "Endpoint tidak ditemukan" });
});

// Penanganan error
app.use((err: any, req: Request, res: Response, next: NextFunction) => {
  if (err instanceof multer.MulterError) {
    const msg = err.code === "LIMIT_FILE_SIZE" ? "Ukuran file maksimal 2MB" : err.message;
    res.status(400).json({ success: false, message: msg });
    return;
  }
  if (err.name === "UploadError") {
    res.status(400).json({ success: false, message: err.message });
    return;
  }
  if (err.type === "entity.parse.failed") {
    res.status(400).json({ success: false, message: "Format JSON tidak valid" });
    return;
  }

  console.error(err);
  res.status(500).json({ success: false, message: "Terjadi kesalahan pada server" });
});

const PORT = process.env.PORT || 3000;

// Di Vercel server dijalankan otomatis, jadi listen hanya dipakai saat lokal
if (!process.env.VERCEL) {
  app.listen(PORT, () => {
    console.log(`Server berjalan di http://localhost:${PORT}`);
  });
}

export default app;