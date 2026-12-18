# Dokumentasi Integrasi AI Sales Reporting
**Proyek:** Website Nasi Kampus Samarinda  
**Bagian:** AI Engineer  
**Service:** Python FastAPI  
**Backend utama:** Node.js + Express.js + Prisma ORM + MySQL

## 1. Tujuan Integrasi

Menghubungkan modul AI Sales Reporting berbasis Python FastAPI dengan backend website Nasi Kampus.

Node.js bertanggung jawab mengambil data transaksi dari MySQL menggunakan Prisma, sedangkan FastAPI bertanggung jawab menghitung laporan penjualan, membandingkan periode, menghasilkan Business Insights, dan memberikan Business Recommendations.

## 2. Arsitektur Sistem

Alur komunikasi:

1. Owner meminta laporan melalui dashboard.
2. Node.js memvalidasi autentikasi dan role Owner.
3. Node.js mengambil data transaksi dari MySQL menggunakan Prisma.
4. Node.js mengubah data ke format JSON yang diterima FastAPI.
5. FastAPI memproses dan menghitung laporan.
6. FastAPI mengembalikan hasil dalam JSON.
7. Node.js meneruskan hasil kepada dashboard Owner.

**Pembagian tanggung jawab:**

| Komponen | Tanggung jawab |
|---|---|
| Website | Menampilkan laporan |
| Node.js Express | Autentikasi, otorisasi, query database |
| Prisma ORM | Mengambil data transaksi |
| FastAPI | Mengolah dan menganalisis data |
| MySQL | Menyimpan data transaksi |

## 3. Endpoint FastAPI

Base URL lokal:

`http://127.0.0.1:8000/docs`

Endpoint laporan:

`POST /api/v1/reports`

Endpoint pemeriksaan:

`GET /health`

## 4. Format Request

### Laporan bulanan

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
    }
  ]
}
```

### Laporan tahunan

```json
{
  "period_type": "yearly",
  "year": 2026,
  "records": [
    {
      "order_id": "ORDER-001",
      "order_date": "2026-12-01",
      "status": "Selesai",
      "qty": 10,
      "unit_price": 15000
    }
  ]
}
```

Data yang dikirim harus mencakup periode berjalan dan periode sebelumnya.

## 5. Mapping Data Prisma ke FastAPI

Berdasarkan struktur field Prisma yang telah dibahas:

| Database Prisma | Format FastAPI |
|---|---|
| `Order.id` | `order_id` |
| `Order.orderDate` | `order_date` |
| `Order.status` | `status` |
| `OrderItem.qty` | `qty` |
| `OrderItem.unitPrice` | `unit_price` |

Relasi `Order.items` digunakan untuk mengambil detail produk dari setiap pesanan.

Node.js perlu mengubah setiap detail pesanan menjadi satu record untuk FastAPI.

**Catatan:** Mapping ini perlu dicocokkan kembali dengan versi `schema.prisma` yang digunakan Fullstack Developer sebelum implementasi final.

## 6. Aturan Pengolahan Data

Ketentuan yang harus dipertahankan:

- Status `Selesai` dihitung sebagai pesanan selesai.
- Status `Dibatalkan` dihitung sebagai pesanan dibatalkan.
- Status lainnya tidak dihitung sebagai penjualan selesai.
- Produk terjual dihitung dari total `qty` pesanan selesai.
- Nilai penjualan dihitung dari `qty × unit_price` pesanan selesai.
- Pesanan dibatalkan dihitung berdasarkan jumlah `order_id` unik.
- `isActive` tidak digunakan sebagai indikator pembatalan.
- Data pribadi pelanggan tidak perlu dikirim ke FastAPI.
- Pembayaran DP atau lunas tidak menjadi filter penjualan.

Nilai penjualan yang dihasilkan merupakan nilai produk dari pesanan selesai, bukan jumlah uang tunai yang sudah diterima.

## 7. Rentang Query Database

Node.js harus mengambil data periode berjalan dan pembanding.

Contoh laporan bulanan Desember 2026:

- Periode berjalan: 1 Desember 2026 sampai sebelum 1 Januari 2027.
- Periode sebelumnya: 1 November 2026 sampai sebelum 1 Desember 2026.

Contoh laporan tahunan 2026:

- Periode berjalan: 1 Januari 2026 sampai sebelum 1 Januari 2027.
- Periode sebelumnya: 1 Januari 2025 sampai sebelum 1 Januari 2026.

Gunakan batas tanggal eksklusif pada akhir rentang untuk menghindari kesalahan data timestamp.

## 8. Contoh Query Prisma

Contoh berikut merupakan template mapping yang perlu disesuaikan dengan nama model dan relasi aktual:

```javascript
const orders = await prisma.order.findMany({
  where: {
    orderDate: {
      gte: startDate,
      lt: endDate
    }
  },
  select: {
    id: true,
    orderDate: true,
    status: true,
    items: {
      select: {
        qty: true,
        unitPrice: true
      }
    }
  }
});
```

Selanjutnya, ubah hasil query menjadi records:

```javascript
const records = orders.flatMap(order =>
  order.items.map(item => ({
    order_id: String(order.id),
    order_date: order.orderDate
      .toISOString()
      .slice(0, 10),
    status: order.status,
    qty: item.qty,
    unit_price: item.unitPrice
  }))
);
```

**Penting:** Query harus mengambil seluruh status pesanan, bukan hanya `Selesai`. Jika hanya mengambil pesanan selesai, jumlah pembatalan tidak akan akurat.

Pastikan juga tipe `unitPrice` dan `qty` dikonversi menjadi angka JSON yang sesuai jika Prisma menggunakan tipe khusus seperti Decimal atau BigInt.

## 9. Format Response

FastAPI mengembalikan struktur:

```json
{
  "period_type": "monthly",
  "period": "2026-12",
  "summary": {
    "total_orders": 1,
    "total_products_sold": 10,
    "total_revenue": 150000,
    "canceled_orders": 1
  },
  "comparison": {
    "current_period": "2026-12",
    "previous_period": "2026-11",
    "current": {},
    "previous": {},
    "growth": {}
  },
  "business_insights": {
    "details": {},
    "conclusion": "..."
  },
  "business_recommendations": []
}
```

Struktur lengkap mengikuti response aktual FastAPI.

## 10. Keamanan dan Penanganan Error

- Endpoint backend untuk Owner harus dilindungi JWT.
- Validasi role Owner dilakukan di Node.js.
- FastAPI tidak perlu menerima token pelanggan atau data pribadi pelanggan.
- FastAPI sebaiknya hanya dapat diakses melalui jaringan internal backend pada deployment produksi.
- Node.js harus menangani kegagalan koneksi, timeout, dan HTTP error dari FastAPI.
- Jangan menampilkan stack trace atau informasi sensitif kepada pengguna.

## 11. Checklist Integration Testing

- [ ] Endpoint FastAPI dapat diakses dari backend Node.js.
- [ ] Query Prisma mengambil periode berjalan dan pembanding.
- [ ] Seluruh status pesanan ikut dikirim.
- [ ] Mapping field sesuai kontrak FastAPI.
- [ ] Perhitungan pesanan selesai sesuai database.
- [ ] Perhitungan produk terjual sesuai database.
- [ ] Nilai penjualan sesuai database.
- [ ] Jumlah pembatalan sesuai database.
- [ ] Laporan bulanan sesuai.
- [ ] Laporan tahunan sesuai.
- [ ] Owner dapat melihat laporan melalui dashboard.
- [ ] Role selain Owner tidak dapat mengakses laporan Owner.

## 12. Kriteria Penyelesaian

Integrasi dinyatakan selesai setelah data dari database MySQL asli berhasil diambil melalui Prisma, diproses oleh FastAPI, dan hasil laporan tampil dengan benar pada dashboard Owner.

**Catatan akhir:** Pengujian FastAPI menggunakan data simulasi telah dilakukan sebelumnya. Checklist integrasi di atas masih harus dikerjakan bersama Fullstack Developer.