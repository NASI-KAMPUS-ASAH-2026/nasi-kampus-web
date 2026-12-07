/**
 * Konfigurasi koneksi database menggunakan Prisma Client
 * Singleton instance — mencegah koneksi ganda saat hot-reload di development
 */
import { PrismaClient } from '@prisma/client';

/** @type {PrismaClient} */
let prisma;

if (process.env.NODE_ENV === 'production') {
  prisma = new PrismaClient();
} else {
  // Simpan di globalThis agar tidak membuat instance baru setiap kali hot-reload
  if (!globalThis.__prisma) {
    globalThis.__prisma = new PrismaClient();
  }
  prisma = globalThis.__prisma;
}

export default prisma;
