# Nasi Kampus - AI Sales Reporting API

Service Python untuk membuat laporan penjualan bulanan/tahunan. Backend Node.js tetap menjadi pihak yang mengakses MySQL melalui Prisma. FastAPI menerima data transaksi yang sudah disiapkan Node.js, lalu mengembalikan hasil laporan dalam JSON.

## 1. Persyaratan

- Python 3.10 atau lebih baru
- pip

## 2. Instalasi dan menjalankan

```bash
python -m venv .venv
```

Windows:
```bash
.venv\Scripts\activate
```

macOS/Linux:
```bash
source .venv/bin/activate
```

Install dependensi:
```bash
pip install -r requirements.txt
```

Jalankan API dari folder root proyek:
```bash
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

Alamat lokal:
- Health check: http://localhost:8000/health
- Swagger UI: http://localhost:8000/docs

## 3. Endpoint

`POST /api/v1/reports`

Contoh request bulanan:
```json
{
  "period_type": "monthly",
  "year": 2026,
  "month": 12,
  "records": [
    {
      "order_id": "ORDER-001",
      "order_date": "2026-12-01",
      "status": "Selesai",
      "qty": 10,
      "unit_price": 15000
    },
    {
      "order_id": "ORDER-002",
      "order_date": "2026-11-28",
      "status": "Selesai",
      "qty": 10,
      "unit_price": 15000
    },
    {
      "order_id": "ORDER-003",
      "order_date": "2026-12-05",
      "status": "Dibatalkan",
      "qty": 3,
      "unit_price": 10000
    }
  ]
}
```

Untuk laporan tahunan, gunakan `"period_type": "yearly"` dan hilangkan `month`.

## 4. Aturan perhitungan

- Hanya status `Selesai` yang dihitung sebagai pesanan selesai, produk terjual, dan nilai penjualan.
- Hanya status `Dibatalkan` yang dihitung sebagai pesanan dibatalkan.
- Status lain tidak masuk ke ringkasan penjualan maupun pembatalan.
- `is_active` tidak digunakan sebagai penentu status transaksi.
- Nilai penjualan dihitung dari `qty * unit_price`, bukan jumlah uang DP atau uang yang sudah diterima.
- Perbandingan bulanan membandingkan bulan yang diminta dengan bulan sebelumnya.
- Perbandingan tahunan membandingkan tahun yang diminta dengan tahun sebelumnya.
- Jika periode pembanding tidak memiliki penjualan, persentase pertumbuhan dikembalikan sebagai `null` dan kesimpulan menyatakan data pembanding belum tersedia.

## 5. Integrasi dengan Node.js + Prisma

Node.js perlu mengambil data order dan item untuk rentang tanggal yang mencakup periode saat ini dan periode pembanding. Kirim satu record per baris item pesanan. Contoh pemetaan Prisma (sesuaikan nama relasi/field dengan schema.prisma proyek):

```javascript
const records = orders.flatMap((order) =>
  order.orderItems.map((item) => ({
    order_id: String(order.id),
    order_date: order.order_date.toISOString().slice(0, 10),
    status: order.status,
    qty: item.qty,
    unit_price: item.unit_price,
  }))
);

const response = await fetch("http://127.0.0.1:8000/api/v1/reports", {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({
    period_type: "monthly",
    year: 2026,
    month: 12,
    records,
  }),
});

if (!response.ok) {
  const error = await response.json();
  throw new Error(error.detail || "Gagal membuat laporan penjualan");
}

const report = await response.json();
```

Catatan penting:
- Nama relasi `orderItems`, nama kolom tanggal, dan nama kolom harga di atas adalah contoh. Fullstack Developer harus mencocokkannya dengan `schema.prisma`.
- Query Prisma harus mengambil data dari awal periode pembanding sampai sebelum akhir periode berjalan berikutnya. Contoh laporan Desember 2026 memerlukan data 1 November 2026 sampai sebelum 1 Januari 2027.
- Pastikan query mengikutsertakan status semua pesanan pada rentang tersebut, bukan hanya `Selesai`, karena API juga menghitung pembatalan.
- Jangan kirim nama pelanggan, nomor telepon, alamat, catatan pembayaran, hash password, atau data pribadi lainnya.
- Endpoint ini belum dilindungi autentikasi internal. Untuk deployment, batasi akses jaringan atau tambahkan service-to-service authentication. Endpoint laporan di Node.js juga harus tetap memeriksa JWT dan role Owner sebelum memanggil service ini.
- Gunakan URL service internal melalui environment variable, bukan hardcode URL produksi.

## 6. Batasan versi awal

Versi ini memproses data yang dikirim Node.js dan tidak mengakses MySQL secara langsung. Ini disengaja agar hanya backend Node.js/Prisma yang mengelola koneksi database. Belum termasuk deployment, autentikasi antar-service, logging terstruktur, maupun pengujian otomatis.
