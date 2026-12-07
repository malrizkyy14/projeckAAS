import "dotenv/config";
import fs from "fs";
import mysql from "mysql2/promise";

export const db = mysql.createPool({
  host: process.env.DB_HOST,
  port: Number(process.env.DB_PORT || 3306),
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
  decimalNumbers: true,
  ssl:
    process.env.DB_SSL === "true"
      ? fs.existsSync("ca.pem")
        ? { ca: fs.readFileSync("ca.pem") } // kalau ca.pem ada, server diverifikasi
        : { rejectUnauthorized: false } // kalau tidak ada, tetap SSL tanpa verifikasi
      : undefined,
});