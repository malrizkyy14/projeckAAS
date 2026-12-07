import multer from "multer";
import cloudinary from "../config/cloudinary";

// File ditampung dulu di memori, lalu dikirim ke Cloudinary
export const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 2 * 1024 * 1024 }, // maksimal 2MB
  fileFilter: (req, file, cb) => {
    const allowed = ["image/jpeg", "image/png", "image/webp"];
    if (!allowed.includes(file.mimetype)) {
      const err = new Error("Tipe file harus JPG, PNG, atau WEBP");
      err.name = "UploadError";
      return cb(err);
    }
    cb(null, true);
  },
});

// Kirim gambar ke Cloudinary, hasilnya URL gambar
export const uploadToCloudinary = (buffer: Buffer): Promise<string> => {
  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream({ folder: "umkm-toko" }, (error, result) => {
      if (error || !result) return reject(error ?? new Error("Upload ke Cloudinary gagal"));
      resolve(result.secure_url);
    });
    stream.end(buffer);
  });
};

// Hapus gambar di Cloudinary berdasarkan URL-nya
export const deleteImage = async (url?: string | null) => {
  if (!url) return;
  // https://res.cloudinary.com/xxx/image/upload/v123/umkm-toko/abc.jpg -> umkm-toko/abc
  const match = url.match(/\/upload\/(?:v\d+\/)?(.+)\.[a-zA-Z]+$/);
  if (match) await cloudinary.uploader.destroy(match[1]);
};
