/**
 * Controller Bahan Baku (Ingredients)
 * Mengelola master bahan, stok, dan ringkasan bahan
 */
import prisma from '../config/database.js';
import { generateIngredientCode } from '../utils/generateOrderId.js';

export const INGREDIENT_CATEGORIES = [
  'Protein',
  'Sayuran',
  'Bumbu & Rempah',
  'Bahan Pokok',
  'Kemasan & Pelengkap',
  'Minuman & Snack',
];

/**
 * Ambil daftar bahan baku (Authenticated)
 */
export async function getIngredients(req, res) {
  try {
    const { q, category, lowStockOnly } = req.query;

    const where = {};
    if (q) {
      where.name = { contains: q.trim() };
    }
    if (category && category !== 'all') {
      where.category = category;
    }

    let ingredients = await prisma.ingredient.findMany({
      where,
      orderBy: { name: 'asc' },
    });

    if (lowStockOnly === 'true' || lowStockOnly === true) {
      ingredients = ingredients.filter((i) => Number(i.currentStock) <= Number(i.minStock));
    }

    return res.json({
      success: true,
      data: ingredients,
    });
  } catch (error) {
    console.error('Error getIngredients:', error);
    return res.status(500).json({ success: false, message: 'Gagal mengambil daftar bahan baku.', error: error.message });
  }
}

/**
 * Ambil single bahan baku
 */
export async function getIngredient(req, res) {
  try {
    const { id } = req.params;
    const ingId = isNaN(Number(id)) ? null : parseInt(id, 10);

    const ingredient = await prisma.ingredient.findFirst({
      where: {
        OR: [
          ...(ingId ? [{ id: ingId }] : []),
          { code: id },
        ],
      },
    });

    if (!ingredient) {
      return res.status(404).json({ success: false, message: 'Bahan baku tidak ditemukan.' });
    }

    return res.json({ success: true, data: ingredient });
  } catch (error) {
    console.error('Error getIngredient:', error);
    return res.status(500).json({ success: false, message: 'Gagal mengambil detail bahan baku.', error: error.message });
  }
}

/**
 * Tambah bahan baku baru (Owner only)
 */
export async function createIngredient(req, res) {
  try {
    const { name, category, unit, initialStock = 0, minStock = 0 } = req.body;

    const trimmedName = (name || '').trim();
    if (!trimmedName) {
      return res.status(400).json({ success: false, message: 'Nama bahan tidak boleh kosong.' });
    }
    if (!category || !INGREDIENT_CATEGORIES.includes(category)) {
      return res.status(400).json({ success: false, message: 'Kategori bahan tidak valid.' });
    }
    if (!unit || !unit.trim()) {
      return res.status(400).json({ success: false, message: 'Satuan bahan wajib ditentukan.' });
    }

    const existing = await prisma.ingredient.findFirst({
      where: { name: trimmedName },
    });
    if (existing) {
      return res.status(400).json({ success: false, message: `Bahan dengan nama "${trimmedName}" sudah terdaftar.` });
    }

    // Hitung nomor urut untuk generate code ING-XXX
    const count = await prisma.ingredient.count();
    const code = generateIngredientCode(count + 1);

    const newIngredient = await prisma.ingredient.create({
      data: {
        code,
        name: trimmedName,
        category,
        unit: unit.trim(),
        currentStock: Math.max(0, parseFloat(initialStock) || 0),
        minStock: Math.max(0, parseFloat(minStock) || 0),
      },
    });

    return res.status(201).json({
      success: true,
      message: 'Bahan baku berhasil ditambahkan.',
      data: newIngredient,
    });
  } catch (error) {
    console.error('Error createIngredient:', error);
    return res.status(500).json({ success: false, message: 'Gagal menambahkan bahan baku.', error: error.message });
  }
}

/**
 * Update bahan baku (Owner only)
 */
export async function updateIngredient(req, res) {
  try {
    const { id } = req.params;
    const ingId = parseInt(id, 10);
    const { name, category, unit, minStock } = req.body;

    const ingredient = await prisma.ingredient.findUnique({ where: { id: ingId } });
    if (!ingredient) {
      return res.status(404).json({ success: false, message: 'Bahan baku tidak ditemukan.' });
    }

    const trimmedName = (name || '').trim();
    if (!trimmedName) {
      return res.status(400).json({ success: false, message: 'Nama bahan tidak boleh kosong.' });
    }

    // Cek duplikasi dengan item lain
    const duplicate = await prisma.ingredient.findFirst({
      where: {
        name: trimmedName,
        id: { not: ingId },
      },
    });
    if (duplicate) {
      return res.status(400).json({ success: false, message: `Bahan dengan nama "${trimmedName}" sudah digunakan.` });
    }

    const updated = await prisma.ingredient.update({
      where: { id: ingId },
      data: {
        name: trimmedName,
        category: category || ingredient.category,
        unit: unit ? unit.trim() : ingredient.unit,
        minStock: minStock !== undefined ? Math.max(0, parseFloat(minStock) || 0) : ingredient.minStock,
      },
    });

    return res.json({
      success: true,
      message: 'Bahan baku berhasil diperbarui.',
      data: updated,
    });
  } catch (error) {
    console.error('Error updateIngredient:', error);
    return res.status(500).json({ success: false, message: 'Gagal memperbarui bahan baku.', error: error.message });
  }
}

/**
 * Hapus bahan baku (Owner only)
 */
export async function deleteIngredient(req, res) {
  try {
    const { id } = req.params;
    const ingId = parseInt(id, 10);

    const ingredient = await prisma.ingredient.findUnique({
      where: { id: ingId },
      include: { purchaseItems: { take: 1 } },
    });

    if (!ingredient) {
      return res.status(404).json({ success: false, message: 'Bahan baku tidak ditemukan.' });
    }

    if (ingredient.purchaseItems.length > 0) {
      return res.status(400).json({
        success: false,
        message: `Bahan "${ingredient.name}" sudah memiliki riwayat transaksi pembelian dan tidak boleh dihapus agar data konsisten.`,
      });
    }

    await prisma.ingredient.delete({ where: { id: ingId } });

    return res.json({
      success: true,
      message: `Bahan "${ingredient.name}" berhasil dihapus.`,
      id: ingId,
    });
  } catch (error) {
    console.error('Error deleteIngredient:', error);
    return res.status(500).json({ success: false, message: 'Gagal menghapus bahan baku.', error: error.message });
  }
}

/**
 * Ringkasan stok bahan baku
 */
export async function getStockSummary(req, res) {
  try {
    const all = await prisma.ingredient.findMany({
      orderBy: { name: 'asc' },
    });

    const lowStockList = all.filter((i) => Number(i.currentStock) <= Number(i.minStock));

    const byCategory = {};
    INGREDIENT_CATEGORIES.forEach((cat) => {
      byCategory[cat] = { count: 0, items: [] };
    });

    all.forEach((i) => {
      if (!byCategory[i.category]) {
        byCategory[i.category] = { count: 0, items: [] };
      }
      byCategory[i.category].count += 1;
      byCategory[i.category].items.push(i);
    });

    return res.json({
      success: true,
      data: {
        totalIngredients: all.length,
        lowStockCount: lowStockList.length,
        lowStockList,
        byCategory,
      },
    });
  } catch (error) {
    console.error('Error getStockSummary:', error);
    return res.status(500).json({ success: false, message: 'Gagal mengambil ringkasan stok.', error: error.message });
  }
}
