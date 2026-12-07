# 🚀 Nasi Kampus Samarinda — Backend API Documentation

Backend REST API untuk website katering "Nasi Kampus Samarinda", dibangun dengan **Node.js + Express.js + MySQL (Laragon) + Prisma ORM + JWT Authentication**.

---

## 📋 Prasyarat
1. **Laragon** sudah terinstal di komputer.
2. MySQL aktif di Laragon (klik **"Start All"** di Laragon).
3. Database `nasi_kampus_db` sudah terhubung pada `mysql://root:@localhost:3306/nasi_kampus_db`.

---

## 🛠️ Cara Menjalankan Project

### 1. Jalankan Backend Server
Buka terminal baru di root project atau di folder `backend`:
```bash
# Dari root project
npm run server

# Atau dari dalam folder backend
cd backend
npm run dev
```
Server backend akan berjalan di **`http://localhost:3000`**.

### 2. Jalankan Frontend
Buka terminal lain di root project:
```bash
npm run dev
```
Frontend akan berjalan di **`http://localhost:5173`** dan sudah otomatis di-proxy ke backend melalui Vite.

### 3. Membuka GUI Database (Prisma Studio)
Untuk melihat dan mengelola isi tabel MySQL secara visual di browser:
```bash
npm run db:studio
# Atau
cd backend && npx prisma studio
```
Buka browser di **`http://localhost:5555`**.

---

## 👥 Akun Bawaan (Default Login)

| Role | Email | Password | Akses URL |
|------|-------|----------|-----------|
| **Admin** | `admin@nasikampus.com` | `admin123` | `/admin/login` atau `/login` |
| **Pemilik (Owner)** | `owner@nasikampus.com` | `owner123` | `/owner/login` atau `/login` |
| **Tim Dapur** | `dapur@nasikampus.com` | `dapur123` | `/dapur/login` atau `/login` |

---

## 📡 Daftar Endpoint API

### 🔐 Autentikasi (`/api/auth`)
- `POST /api/auth/login` — Login user (Admin, Owner, Kitchen) dan dapatkan token JWT.
- `GET /api/auth/me` — Ambil data profil user yang sedang login (Bearer token).
- `PUT /api/auth/change-password` — Ganti password user yang sedang login.

### 🍱 Produk Menu (`/api/products`)
- `GET /api/products` — Daftar menu nasi kotak & snack box (publik).
- `GET /api/products/:slug` — Detail produk (publik).
- `POST /api/products` — Tambah produk baru (Owner, multipart/form-data upload gambar).
- `PUT /api/products/:id` — Update produk (Owner).
- `DELETE /api/products/:id` — Hapus/nonaktifkan produk (Owner).

### 📦 Pesanan (`/api/orders`)
- `POST /api/orders` — Buat pesanan baru oleh pelanggan dari checkout website (publik).
- `GET /api/orders/track?q=...` — Lacak pesanan berdasarkan Kode Pesanan atau No. WhatsApp (publik).
- `GET /api/orders/:code` — Ambil detail pesanan berdasarkan kode (publik).
- `GET /api/orders` — Ambil daftar pesanan dengan filter status & tanggal (Admin/Owner/Kitchen).
- `PATCH /api/orders/:id/status` — Perbarui status pesanan & catatan DP (Admin/Owner/Kitchen).
- `GET /api/orders/summary?days=7` — Ringkasan metrik pesanan dan omzet (Admin/Owner).

### 🧂 Master Bahan Baku (`/api/ingredients`)
- `GET /api/ingredients` — Ambil daftar bahan baku, filter kategori, stok menipis.
- `GET /api/ingredients/:id` — Detail bahan baku.
- `POST /api/ingredients` — Tambah master bahan baru (Owner).
- `PUT /api/ingredients/:id` — Edit master bahan (Owner).
- `DELETE /api/ingredients/:id` — Hapus bahan baku (Owner, terlindungi jika sudah ada transaksi).
- `GET /api/ingredients/summary` — Ringkasan stok & alert bahan menipis.

### 🛒 Transaksi Belanja Bahan (`/api/purchases`)
- `GET /api/purchases` — Daftar pembelian bahan (Kitchen hanya melihat miliknya, Owner melihat semua).
- `GET /api/purchases/:id` — Detail pembelian bahan.
- `POST /api/purchases` — Catat pembelian baru multi-item (otomatis menambah stok bahan).
- `PUT /api/purchases/:id` — Edit transaksi pembelian (koreksi delta stok otomatis).
- `GET /api/purchases/summary?days=30` — Ringkasan pengeluaran & tren belanja bahan.

### 📊 Laporan & Dashboard (`/api/reports`)
- `GET /api/reports/kitchen` — Metrik dasbor tim dapur (antrean masuk, sedang dimasak, siap dijemput).
- `GET /api/reports/owner` — Laporan keuangan terpadu pemilik (omzet, pengeluaran bahan, laba kotor).
