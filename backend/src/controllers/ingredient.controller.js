/**
 * Controller Bahan Baku (Ingredients)
 * Mengelola master bahan, stok, dan ringkasan bahan
 */
import prisma from '../config/database.js';
import { generateIngredientCode } from '../utils/generateOrderId.js';

export const INGREDIENT_CATEGORIES = [
  'Bahan Pokok',
  'Protein Hewani',
  'Sayuran dan Bumbu',
  'Bahan Pelengkap',
  'Minuman dan Snack',
  'Kemasan dan Perlengkapan',
  'Lainnya',
  'Protein',
  'Sayuran',
  'Bumbu & Rempah',
  'Kemasan & Pelengkap',
  'Minuman & Snack',
];

/**
 * Ambil daftar bahan baku (Authenticated)
 */
export async function getIngredients(req, res) {
  try {
    const { q, category, status } = req.query;

    const where = {};
    if (q) {
      where.name = { contains: q.trim() };
    }
    if (category && category !== 'all') {
      where.category = category;
    }
    if (status === 'active') {
      where.isActive = true;
    } else if (status === 'inactive') {
      where.isActive = false;
    }

    const ingredients = await prisma.ingredient.findMany({
      where,
      orderBy: { name: 'asc' },
    });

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

    // Hitung nomor urut berdasarkan ID terakhir untuk generate code ING-XXX yang aman dari bentrok
    const lastIng = await prisma.ingredient.findFirst({
      orderBy: { id: 'desc' },
      select: { id: true },
    });
    const code = generateIngredientCode((lastIng?.id || 0) + 1);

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
    const { name, category, unit, minStock, isActive } = req.body;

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
        ...(typeof isActive === 'boolean' ? { isActive } : {}),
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
 * Aktifkan atau nonaktifkan bahan baku (Owner only)
 * Menggantikan penghapusan fisik agar riwayat pembelian tetap aman terjaga
 */
export async function toggleIngredientStatus(req, res) {
  try {
    const { id } = req.params;
    const ingId = parseInt(id, 10);

    const ingredient = await prisma.ingredient.findUnique({
      where: { id: ingId },
    });

    if (!ingredient) {
      return res.status(404).json({ success: false, message: 'Bahan baku tidak ditemukan.' });
    }

    const nextActive =
      typeof req.body?.isActive === 'boolean' ? req.body.isActive : !ingredient.isActive;

    const updated = await prisma.ingredient.update({
      where: { id: ingId },
      data: { isActive: nextActive },
    });

    return res.json({
      success: true,
      message: nextActive
        ? `Bahan "${updated.name}" berhasil diaktifkan.`
        : `Bahan "${updated.name}" berhasil dinonaktifkan.`,
      data: updated,
    });
  } catch (error) {
    console.error('Error toggleIngredientStatus:', error);
    return res.status(500).json({ success: false, message: 'Gagal mengubah status bahan baku.', error: error.message });
  }
}

/**
 * Ringkasan katalog bahan baku
 */
export async function getStockSummary(req, res) {
  try {
    const all = await prisma.ingredient.findMany({
      orderBy: { name: 'asc' },
    });

    const activeCount = all.filter((i) => i.isActive !== false).length;
    const inactiveCount = all.length - activeCount;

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
        activeCount,
        inactiveCount,
        byCategory,
      },
    });
  } catch (error) {
    console.error('Error getStockSummary:', error);
    return res.status(500).json({ success: false, message: 'Gagal mengambil ringkasan bahan.', error: error.message });
  }
}
