# API Toko UMKM

REST API dengan Node.js, Express.js (TypeScript), dan MySQL.

## Cara Menjalankan

1. Buat database: import `database.sql` lewat phpMyAdmin / MySQL
2. Salin `.env.example` menjadi `.env`, lalu sesuaikan isinya
3. Isi `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` di `.env` (dari dashboard cloudinary.com)
4. `npm install`
5. `npm run seed` (membuat akun uji + data contoh)
6. `npm run dev`

## Akun Pengujian

| Role  | Email          | Password |
| ----- | -------------- | -------- |
| admin | admin@umkm.com | admin123 |
| user  | user@umkm.com  | user123  |

## ERD

```mermaid
erDiagram
    users ||--o{ products : "created_by"
    users ||--o{ orders : "user_id"
    products ||--o{ orders : "product_id"
    categories ||--o{ products : "category_id"
    users {
        INT id PK
        VARCHAR name
        VARCHAR email UK
        VARCHAR password
        ENUM role
        TIMESTAMP created_at
    }
    categories {
        INT id PK
        VARCHAR name UK
        TEXT description
        TIMESTAMP created_at
    }
    orders {
        INT id PK
        INT user_id FK
        INT product_id FK
        INT quantity
        DECIMAL total_price
        TIMESTAMP created_at
    }
    products {
        INT id PK
        INT category_id FK
        INT created_by FK
        VARCHAR name
        TEXT description
        DECIMAL price
        INT stock
        VARCHAR image
        TIMESTAMP created_at
        TIMESTAMP updated_at
    }
```

## Endpoint

| Method | URL                      | Akses  | Keterangan                          |
| ------ | ------------------------ | ------ | ----------------------------------- |
| POST   | /api/auth/register       | publik | Daftar akun (role otomatis `user`)  |
| POST   | /api/auth/login          | publik | Login, mengembalikan token JWT      |
| GET    | /api/auth/me             | login  | Data user yang sedang login         |
| GET    | /api/categories          | login  | Daftar kategori                     |
| GET    | /api/categories/:id      | login  | Detail kategori                     |
| POST   | /api/categories          | admin  | Tambah kategori                     |
| PUT    | /api/categories/:id      | admin  | Ubah kategori                       |
| DELETE | /api/categories/:id      | admin  | Hapus kategori (409 jika dipakai)   |
| GET    | /api/products            | login  | Daftar produk (`?search=&category_id=`) |
| GET    | /api/products/:id        | login  | Detail produk                       |
| POST   | /api/products            | admin  | Tambah produk (form-data + `image`) |
| PUT    | /api/products/:id        | admin  | Ubah produk (form-data, `image` opsional) |
| DELETE | /api/products/:id        | admin  | Hapus produk (409 jika pernah dipesan) |
| POST   | /api/orders              | login  | Pesan produk, stok otomatis berkurang (body: `product_id`, `quantity`) |

Header untuk endpoint privat: `Authorization: Bearer <token>`

Field produk (form-data): `name`, `description`, `price`, `stock`, `category_id`, `image` (JPG/PNG/WEBP, maks 2MB, disimpan di Cloudinary). Gambar disimpan di Cloudinary, URL-nya muncul di `image_url`.

## Format Response

```json
{ "success": true, "message": "...", "data": {} }
{ "success": false, "message": "...", "errors": ["..."] }
```

Status code: 200 OK, 201 Created, 400 validasi gagal, 401 belum login / token salah, 403 bukan admin, 404 tidak ditemukan, 409 data duplikat / masih dipakai, 500 error server.
