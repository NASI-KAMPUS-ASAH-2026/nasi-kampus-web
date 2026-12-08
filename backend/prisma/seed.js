// ===========================================================================
// Seed File - Nasi Kampus Samarinda
// ===========================================================================

import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

/** Data user awal untuk seeding */
const usersData = [
  {
    name: 'Admin Nasi Kampus',
    email: 'admin@nasikampus.com',
    password: 'admin123',
    role: 'admin',
  },
  {
    name: 'Bapak Bayu (Owner)',
    email: 'owner@nasikampus.com',
    password: 'owner123',
    role: 'owner',
  },
  {
    name: 'Tim Dapur',
    email: 'dapur@nasikampus.com',
    password: 'dapur123',
    role: 'kitchen',
  },
];

/** Data produk (14 paket) sesuai data frontend */
const productsData = [
  // ==================== NASI BOX ====================
  {
    slug: 'paket-1',
    name: 'Paket 1',
    category: 'nasi-box',
    price: 12000,
    packaging: 'Styrofoam',
    bestSeller: false,
    featured: false,
    items: ['Nasi', 'Ayam Krispi', 'Lalapan', 'Sambel Sachet'],
    description:
      'Nasi, Ayam Krispi, Lalapan, dan Sambel Sachet. Kemasan: Styrofoam.',
  },
  {
    slug: 'paket-2',
    name: 'Paket 2',
    category: 'nasi-box',
    price: 15000,
    packaging: 'Kotak Standar',
    bestSeller: true,
    featured: true,
    items: [
      'Nasi',
      'Ayam Krispi',
      'Lalapan',
      'Tempe',
      'Sambel',
      'AMDK',
      'Sendok',
    ],
    description:
      'Nasi, Ayam Krispi, Lalapan, Tempe, Sambel, AMDK (Air Minum Dalam Kemasan), dan Sendok.',
  },
  {
    slug: 'paket-2-ayam-bumbu',
    name: 'Paket 2 Ayam Bumbu',
    category: 'nasi-box',
    price: 17000,
    packaging: 'Kotak Standar',
    bestSeller: false,
    featured: false,
    items: [
      'Nasi',
      'Ayam Bumbu',
      'Lalapan',
      'Tempe',
      'Sambel',
      'AMDK',
      'Sendok',
    ],
    description:
      'Nasi, Ayam Bumbu, Lalapan, Tempe, Sambel, AMDK (Air Minum Dalam Kemasan), dan Sendok.',
  },
  {
    slug: 'paket-3',
    name: 'Paket 3',
    category: 'nasi-box',
    price: 17000,
    packaging: 'Kotak Standar',
    bestSeller: false,
    featured: false,
    items: [
      'Nasi',
      'Ayam Serondeng',
      'Lalapan',
      'Tempe',
      'Sambel Ijo',
      'Sendok',
    ],
    description:
      'Nasi, Ayam Serondeng, Lalapan, Tempe, Sambel Ijo, dan Sendok.',
  },
  {
    slug: 'paket-4',
    name: 'Paket 4',
    category: 'nasi-box',
    price: 20000,
    packaging: 'Kotak Lengkap',
    bestSeller: true,
    featured: true,
    items: [
      'Nasi',
      'Ayam Serondeng/Bumbu',
      'Lalapan',
      'Tempe',
      'Sambel Ijo',
      'AMDK',
      'Buah',
      'Kerupuk',
      'Sendok',
    ],
    description:
      'Nasi, Ayam Serondeng/Bumbu, Lalapan, Tempe, Sambel Ijo, AMDK, Buah, Kerupuk, dan Sendok.',
  },
  {
    slug: 'paket-5',
    name: 'Paket 5',
    category: 'nasi-box',
    price: 25000,
    packaging: 'Kotak Motif',
    bestSeller: false,
    featured: true,
    items: [
      'Nasi',
      'Ayam Juragan / Ikan Nila',
      'Lalapan',
      'Sambel Ijo',
      'Tempe',
      'Sendok',
    ],
    description:
      'Nasi, pilihan Ayam Juragan atau Ikan Nila, Lalapan, Sambel Ijo, Tempe, dan Sendok. Kemasan: Kotak Motif.',
  },
  {
    slug: 'paket-spesial',
    name: 'Paket Spesial',
    category: 'nasi-box',
    price: 30000,
    packaging: 'Kotak Spesial',
    bestSeller: false,
    featured: true,
    items: [
      'Nasi',
      'Ayam Juragan',
      'Lalapan',
      'Tempe',
      'Sambel Ijo',
      'Buah',
      'Kerupuk',
      'Sendok',
      'AMDK',
    ],
    description:
      'Nasi, Ayam Juragan, Lalapan, Tempe, Sambel Ijo, Buah, Kerupuk, Sendok, dan AMDK.',
  },
  {
    slug: 'paket-bebek',
    name: 'Paket Bebek',
    category: 'nasi-box',
    price: 33000,
    packaging: 'Kotak Motif',
    bestSeller: false,
    featured: true,
    items: [
      'Nasi',
      'Bebek Juragan',
      'Lalapan',
      'Tempe',
      'Sambel Ijo',
      'Sendok',
    ],
    description:
      'Nasi, Bebek Juragan, Lalapan, Tempe, Sambel Ijo, dan Sendok. Kemasan: Kotak Motif.',
  },

  // ==================== SNACK BOX ====================
  {
    slug: 'snack-box-1',
    name: 'Snack Box 1',
    category: 'snack-box',
    price: 5000,
    packaging: 'Kotak Snack',
    bestSeller: false,
    featured: false,
    items: ['Air Mineral Gelas (AMDK)', '2 Kue', 'Permen'],
    description: 'Berisi air mineral gelas (AMDK), 2 kue, dan permen.',
  },
  {
    slug: 'snack-box-2',
    name: 'Snack Box 2',
    category: 'snack-box',
    price: 7000,
    packaging: 'Kotak Snack',
    bestSeller: false,
    featured: false,
    items: ['Air Mineral Gelas (AMDK)', '3 Kue', 'Permen'],
    description: 'Berisi air mineral gelas (AMDK), 3 kue, dan permen.',
  },
  {
    slug: 'snack-box-3',
    name: 'Snack Box 3',
    category: 'snack-box',
    price: 10000,
    packaging: 'Kotak Warna',
    bestSeller: false,
    featured: true,
    items: ['Air Mineral Gelas (AMDK)', '4 Kue', 'Permen', 'Kotak Warna'],
    description:
      'Berisi air mineral gelas (AMDK), 4 kue, permen, dan kotak warna.',
  },
  {
    slug: 'snack-box-4',
    name: 'Snack Box 4',
    category: 'snack-box',
    price: 12000,
    packaging: 'Kotak Warna',
    bestSeller: false,
    featured: false,
    items: ['Teh Kotak (STee)', '4 Kue', 'Permen', 'Kotak Warna'],
    description:
      'Berisi teh kotak (STee), 4 kue, permen, dan kotak warna.',
  },
  {
    slug: 'snack-box-5',
    name: 'Snack Box 5',
    category: 'snack-box',
    price: 15000,
    packaging: 'Kotak Warna',
    bestSeller: false,
    featured: true,
    items: ['Teh Kotak (STee)', '5 Kue', 'Permen', 'Kotak Warna'],
    description:
      'Berisi teh kotak (STee), 5 kue, permen, dan kotak warna.',
  },
  {
    slug: 'snack-premium',
    name: 'Snack Premium',
    category: 'snack-box',
    price: 25000,
    packaging: 'Kotak Warna',
    bestSeller: false,
    featured: true,
    items: ['Teh Kotak', '3 Kue Premium', 'Permen', 'Kotak Warna'],
    description:
      'Berisi Teh Kotak, 3 kue premium, permen, dan kotak warna.',
  },
];

/** Data bahan baku awal (15 item) sesuai ingredientsData.js frontend */
const ingredientsData = [
  {
    code: 'ING-001',
    name: 'Ayam Broiler',
    category: 'Protein',
    unit: 'kg',
    currentStock: 25,
    minStock: 10,
  },
  {
    code: 'ING-002',
    name: 'Bebek Peking',
    category: 'Protein',
    unit: 'kg',
    currentStock: 8,
    minStock: 5,
  },
  {
    code: 'ING-003',
    name: 'Tempe',
    category: 'Protein',
    unit: 'papan',
    currentStock: 15,
    minStock: 8,
  },
  {
    code: 'ING-004',
    name: 'Beras Premium',
    category: 'Bahan Pokok',
    unit: 'kg',
    currentStock: 50,
    minStock: 20,
  },
  {
    code: 'ING-005',
    name: 'Minyak Goreng',
    category: 'Bahan Pokok',
    unit: 'liter',
    currentStock: 20,
    minStock: 10,
  },
  {
    code: 'ING-006',
    name: 'Cabai Rawit',
    category: 'Bumbu & Rempah',
    unit: 'kg',
    currentStock: 3,
    minStock: 2,
  },
  {
    code: 'ING-007',
    name: 'Cabai Merah Besar',
    category: 'Bumbu & Rempah',
    unit: 'kg',
    currentStock: 4,
    minStock: 2,
  },
  {
    code: 'ING-008',
    name: 'Bawang Merah',
    category: 'Bumbu & Rempah',
    unit: 'kg',
    currentStock: 5,
    minStock: 3,
  },
  {
    code: 'ING-009',
    name: 'Bawang Putih',
    category: 'Bumbu & Rempah',
    unit: 'kg',
    currentStock: 4,
    minStock: 2,
  },
  {
    code: 'ING-010',
    name: 'Lalapan (Timun, Kubis, Kemangi)',
    category: 'Sayuran',
    unit: 'paket',
    currentStock: 20,
    minStock: 10,
  },
  {
    code: 'ING-011',
    name: 'Kotak Nasi Standar',
    category: 'Kemasan & Pelengkap',
    unit: 'pcs',
    currentStock: 200,
    minStock: 100,
  },
  {
    code: 'ING-012',
    name: 'Styrofoam',
    category: 'Kemasan & Pelengkap',
    unit: 'pcs',
    currentStock: 150,
    minStock: 50,
  },
  {
    code: 'ING-013',
    name: 'Air Mineral Gelas (AMDK)',
    category: 'Minuman & Snack',
    unit: 'karton',
    currentStock: 10,
    minStock: 5,
  },
  {
    code: 'ING-014',
    name: 'Teh Kotak (STee)',
    category: 'Minuman & Snack',
    unit: 'karton',
    currentStock: 8,
    minStock: 4,
  },
  {
    code: 'ING-015',
    name: 'Serondeng',
    category: 'Bumbu & Rempah',
    unit: 'kg',
    currentStock: 2,
    minStock: 1,
  },
];

/**
 * Fungsi utama untuk menjalankan seeding database.
 * Membuat user, produk, dan bahan baku awal.
 */
async function main() {
  console.log('🌱 Memulai seeding database Nasi Kampus Samarinda...\n');

  // ===================== SEED USERS =====================
  console.log('👤 Seeding users...');
  let userCount = 0;

  for (const userData of usersData) {
    const hashedPassword = bcrypt.hashSync(userData.password, 10);

    await prisma.user.upsert({
      where: { email: userData.email },
      update: {
        name: userData.name,
        password: hashedPassword,
        role: userData.role,
      },
      create: {
        name: userData.name,
        email: userData.email,
        password: hashedPassword,
        role: userData.role,
      },
    });

    userCount++;
    console.log(`   ✅ User "${userData.name}" (${userData.role})`);
  }

  console.log(`   📊 Total: ${userCount} users berhasil di-seed.\n`);

  // ===================== SEED PRODUCTS =====================
  console.log('📦 Seeding products...');
  let productCount = 0;

  for (const product of productsData) {
    await prisma.product.upsert({
      where: { slug: product.slug },
      update: {
        name: product.name,
        category: product.category,
        price: product.price,
        packaging: product.packaging,
        bestSeller: product.bestSeller,
        featured: product.featured,
        items: product.items,
        description: product.description,
      },
      create: {
        slug: product.slug,
        name: product.name,
        category: product.category,
        price: product.price,
        packaging: product.packaging,
        bestSeller: product.bestSeller,
        featured: product.featured,
        items: product.items,
        description: product.description,
      },
    });

    productCount++;
    console.log(
      `   ✅ Produk "${product.name}" (${product.category}) - Rp${product.price.toLocaleString('id-ID')}`
    );
  }

  console.log(`   📊 Total: ${productCount} produk berhasil di-seed.\n`);

  // ===================== SEED INGREDIENTS =====================
  console.log('🧅 Seeding ingredients (bahan baku)...');
  let ingredientCount = 0;

  for (const ingredient of ingredientsData) {
    await prisma.ingredient.upsert({
      where: { code: ingredient.code },
      update: {
        name: ingredient.name,
        category: ingredient.category,
        unit: ingredient.unit,
        currentStock: ingredient.currentStock,
        minStock: ingredient.minStock,
      },
      create: {
        code: ingredient.code,
        name: ingredient.name,
        category: ingredient.category,
        unit: ingredient.unit,
        currentStock: ingredient.currentStock,
        minStock: ingredient.minStock,
      },
    });

    ingredientCount++;
    console.log(
      `   ✅ Bahan "${ingredient.name}" (${ingredient.code}) - Stok: ${ingredient.currentStock} ${ingredient.unit}`
    );
  }

  console.log(
    `   📊 Total: ${ingredientCount} bahan baku berhasil di-seed.\n`
  );

  // ===================== RINGKASAN =====================
  console.log('='.repeat(50));
  console.log('🎉 Seeding selesai!');
  console.log(`   👤 Users      : ${userCount}`);
  console.log(`   📦 Produk     : ${productCount}`);
  console.log(`   🧅 Bahan Baku : ${ingredientCount}`);
  console.log('='.repeat(50));
}

main()
  .then(async () => {
    await prisma.$disconnect();
  })
  .catch(async (e) => {
    console.error('❌ Error saat seeding:', e);
    await prisma.$disconnect();
    process.exit(1);
  });
