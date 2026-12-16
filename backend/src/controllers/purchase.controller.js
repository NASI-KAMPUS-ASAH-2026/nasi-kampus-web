/**
 * Controller Transaksi Pembelian Bahan Baku (Purchases)
 * Mengelola pencatatan belanja bahan baku dan ringkasan pengeluaran
 */
import prisma from '../config/database.js';
import { generatePurchaseCode } from '../utils/generateOrderId.js';
import { INGREDIENT_CATEGORIES } from './ingredient.controller.js';

/**
 * Ambil daftar transaksi pembelian bahan
 */
export async function getPurchases(req, res) {
  try {
    const { q, from, to } = req.query;
    const role = req.user?.role;
    const userId = req.user?.id;

    const where = {};

    // Semua akun Tim Dapur mengakses data transaksi belanja Tim Dapur yang sama
    if (role === 'kitchen') {
      where.createdBy = { role: 'kitchen' };
    }

    if (from || to) {
      where.purchaseDate = {};
      if (from) where.purchaseDate.gte = new Date(from);
      if (to) {
        const toDate = new Date(to);
        toDate.setHours(23, 59, 59, 999);
        where.purchaseDate.lte = toDate;
      }
    }

    if (q) {
      const term = q.trim();
      where.OR = [
        { purchaseCode: { contains: term } },
        { supplier: { contains: term } },
        { notes: { contains: term } },
      ];
    }

    const purchases = await prisma.purchase.findMany({
      where,
      include: {
        createdBy: {
          select: { id: true, name: true, role: true },
        },
        items: {
          include: {
            ingredient: true,
          },
        },
      },
      orderBy: [{ purchaseDate: 'desc' }, { createdAt: 'desc' }],
    });

    return res.json({ success: true, data: purchases });
  } catch (error) {
    console.error('Error getPurchases:', error);
    return res.status(500).json({ success: false, message: 'Gagal mengambil daftar pembelian.', error: error.message });
  }
}

/**
 * Ambil detail transaksi pembelian
 */
export async function getPurchase(req, res) {
  try {
    const { id } = req.params;
    const pId = isNaN(Number(id)) ? null : parseInt(id, 10);

    const purchase = await prisma.purchase.findFirst({
      where: {
        OR: [
          ...(pId ? [{ id: pId }] : []),
          { purchaseCode: id },
        ],
      },
      include: {
        createdBy: {
          select: { id: true, name: true, role: true },
        },
        items: {
          include: {
            ingredient: true,
          },
        },
      },
    });

    if (!purchase) {
      return res.status(404).json({ success: false, message: 'Transaksi pembelian tidak ditemukan.' });
    }

    return res.json({ success: true, data: purchase });
  } catch (error) {
    console.error('Error getPurchase:', error);
    return res.status(500).json({ success: false, message: 'Gagal mengambil detail pembelian.', error: error.message });
  }
}

/**
 * Validasi dan bangun daftar item pembelian (mendukung input nama manual maupun ingredientId)
 */
async function validateAndBuildPurchaseItems(items) {
  const normalizedKeys = [];
  const numericIds = [];

  for (const item of items) {
    const manualName = typeof item.ingredientName === 'string' ? item.ingredientName.trim() : '';
    if (manualName) {
      normalizedKeys.push(`name:${manualName.toLowerCase()}`);
    } else if (item.ingredientId) {
      const idNum = Number(item.ingredientId);
      numericIds.push(idNum);
      normalizedKeys.push(`id:${idNum}`);
    } else {
      return { error: 'Nama bahan pada setiap baris wajib diisi.' };
    }
  }

  if (new Set(normalizedKeys).size !== normalizedKeys.length) {
    return {
      error: 'Terdapat bahan duplikat dalam satu transaksi. Gabungkan jumlahnya dalam satu baris.',
    };
  }

  const manualNames = items
    .map((i) => (typeof i.ingredientName === 'string' ? i.ingredientName.trim() : ''))
    .filter(Boolean);

  const ingredients =
    numericIds.length > 0 || manualNames.length > 0
      ? await prisma.ingredient.findMany({
          where: {
            OR: [
              ...(numericIds.length > 0 ? [{ id: { in: numericIds } }] : []),
              ...(manualNames.length > 0 ? [{ name: { in: manualNames } }] : []),
            ],
          },
        })
      : [];

  const ingById = new Map(ingredients.map((ing) => [ing.id, ing]));
  const ingByName = new Map(ingredients.map((ing) => [ing.name.trim().toLowerCase(), ing]));

  const validatedItems = [];
  let grandTotal = 0;

  for (const item of items) {
    const manualName = typeof item.ingredientName === 'string' ? item.ingredientName.trim() : '';
    const ing = manualName
      ? ingByName.get(manualName.toLowerCase()) || null
      : ingById.get(Number(item.ingredientId)) || null;

    if (!manualName && !ing) {
      return { error: `Bahan dengan ID "${item.ingredientId}" tidak ditemukan.` };
    }

    const displayName = manualName || ing.name;

    const qty = parseFloat(item.qty);
    if (isNaN(qty) || qty <= 0) {
      return { error: `Jumlah untuk bahan "${displayName}" harus lebih besar dari 0.` };
    }

    const unitPrice = parseInt(item.unitPrice, 10);
    if (isNaN(unitPrice) || unitPrice < 0) {
      return { error: `Harga satuan untuk bahan "${displayName}" tidak boleh negatif.` };
    }

    const subtotal = Math.round(qty * unitPrice);
    grandTotal += subtotal;

    validatedItems.push({
      ingredientId: ing ? ing.id : null,
      ingredientName: displayName,
      qty,
      unitPrice,
      subtotal,
    });
  }

  return { validatedItems, grandTotal };
}

/**
 * Buat transaksi pembelian baru multi-item
 */
export async function createPurchase(req, res) {
  try {
    const { purchaseDate, supplier, items, notes = '', receiptImage = null } = req.body;
    const userId = req.user.id;

    if (!purchaseDate) {
      return res.status(400).json({ success: false, message: 'Tanggal pembelian wajib diisi.' });
    }
    const trimmedSupplier = (supplier || '').trim();
    if (!trimmedSupplier) {
      return res.status(400).json({ success: false, message: 'Nama toko wajib diisi.' });
    }
    if (!Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ success: false, message: 'Item pembelian tidak boleh kosong.' });
    }

    const { error: itemError, validatedItems, grandTotal } = await validateAndBuildPurchaseItems(items);
    if (itemError) {
      return res.status(400).json({ success: false, message: itemError });
    }

    // Buat kode transaksi PB-YYYYMM-XXX
    const pDate = new Date(purchaseDate);
    const ym = `${pDate.getFullYear()}${String(pDate.getMonth() + 1).padStart(2, '0')}`;
    const countThisMonth = await prisma.purchase.count({
      where: {
        purchaseCode: { startsWith: `PB-${ym}-` },
      },
    });
    const purchaseCode = generatePurchaseCode(ym, countThisMonth + 1);

    // Eksekusi transaksi database: simpan transaksi & item pembelian secara atomik
    const result = await prisma.$transaction(async (tx) => {
      return tx.purchase.create({
        data: {
          purchaseCode,
          purchaseDate: pDate,
          supplier: trimmedSupplier,
          total: grandTotal,
          notes: (notes || '').trim(),
          receiptImage: receiptImage ? String(receiptImage).trim() : null,
          createdById: userId,
          items: {
            create: validatedItems.map((item) => ({
              ingredientId: item.ingredientId,
              ingredientName: item.ingredientName,
              qty: item.qty,
              unitPrice: item.unitPrice,
              subtotal: item.subtotal,
            })),
          },
        },
        include: {
          items: {
            include: { ingredient: true },
          },
          createdBy: {
            select: { id: true, name: true, role: true },
          },
        },
      });
    });

    return res.status(201).json({
      success: true,
      message: 'Transaksi pembelian berhasil dicatat.',
      data: result,
    });
  } catch (error) {
    console.error('Error createPurchase:', error);
    return res.status(500).json({ success: false, message: 'Gagal mencatat pembelian.', error: error.message });
  }
}

/**
 * Edit transaksi pembelian bahan baku
 */
export async function updatePurchase(req, res) {
  try {
    const { id } = req.params;
    const parsedId = isNaN(Number(id)) ? null : parseInt(id, 10);
    const { purchaseDate, supplier, items, notes, receiptImage } = req.body;
    const currentUser = req.user;

    const oldPurchase = await prisma.purchase.findFirst({
      where: {
        OR: [
          ...(parsedId ? [{ id: parsedId }] : []),
          { purchaseCode: id },
        ],
      },
      include: { items: true, createdBy: true },
    });

    if (!oldPurchase) {
      return res.status(404).json({ success: false, message: 'Transaksi pembelian tidak ditemukan.' });
    }

    const pId = oldPurchase.id;

    // Role check: Tim Dapur berwenang mengedit transaksi milik Tim Dapur
    if (currentUser.role === 'kitchen' && oldPurchase.createdBy?.role !== 'kitchen') {
      return res.status(403).json({
        success: false,
        message: 'Tim Dapur hanya berwenang mengedit transaksi pembelian milik Tim Dapur.',
      });
    }

    if (!purchaseDate) {
      return res.status(400).json({ success: false, message: 'Tanggal pembelian wajib diisi.' });
    }
    const trimmedSupplier = (supplier || '').trim();
    if (!trimmedSupplier) {
      return res.status(400).json({ success: false, message: 'Nama toko wajib diisi.' });
    }
    if (!Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ success: false, message: 'Item pembelian tidak boleh kosong.' });
    }

    const { error: itemError, validatedItems, grandTotal } = await validateAndBuildPurchaseItems(items);
    if (itemError) {
      return res.status(400).json({ success: false, message: itemError });
    }

    // Perbarui transaksi & daftar item secara atomik
    const result = await prisma.$transaction(async (tx) => {
      // 1. Hapus items lama
      await tx.purchaseItem.deleteMany({
        where: { purchaseId: pId },
      });

      // 2. Update transaksi & buat items baru
      return tx.purchase.update({
        where: { id: pId },
        data: {
          purchaseDate: new Date(purchaseDate),
          supplier: trimmedSupplier,
          total: grandTotal,
          notes: (notes || '').trim(),
          ...(receiptImage !== undefined
            ? { receiptImage: receiptImage ? String(receiptImage).trim() : null }
            : {}),
          items: {
            create: validatedItems.map((item) => ({
              ingredientId: item.ingredientId,
              ingredientName: item.ingredientName,
              qty: item.qty,
              unitPrice: item.unitPrice,
              subtotal: item.subtotal,
            })),
          },
        },
        include: {
          items: { include: { ingredient: true } },
          createdBy: { select: { id: true, name: true, role: true } },
        },
      });
    });

    return res.json({
      success: true,
      message: 'Transaksi pembelian berhasil diperbarui.',
      data: result,
    });
  } catch (error) {
    console.error('Error updatePurchase:', error);
    return res.status(500).json({ success: false, message: 'Gagal memperbarui transaksi pembelian.', error: error.message });
  }
}

/**
 * Ringkasan Pembelian Bahan (Purchase Summary)
 */
export async function getPurchaseSummary(req, res) {
  try {
    const days = parseInt(req.query.days, 10) || 30;
    const sinceDate = new Date();
    sinceDate.setDate(sinceDate.getDate() - (days - 1));
    sinceDate.setHours(0, 0, 0, 0);

    const purchases = await prisma.purchase.findMany({
      where: {
        purchaseDate: { gte: sinceDate },
      },
      include: {
        items: {
          include: { ingredient: true },
        },
      },
      orderBy: { purchaseDate: 'desc' },
    });

    const totalSpent = purchases.reduce((sum, p) => sum + p.total, 0);
    const txCount = purchases.length;

    const byCategory = {};
    INGREDIENT_CATEGORIES.forEach((cat) => {
      byCategory[cat] = { amount: 0, count: 0 };
    });

    const byIngredient = {};

    purchases.forEach((p) => {
      (p.items || []).forEach((item) => {
        const cat = item.ingredient?.category || 'Lainnya';
        if (!byCategory[cat]) byCategory[cat] = { amount: 0, count: 0 };
        byCategory[cat].amount += item.subtotal;
        byCategory[cat].count += item.qty;

        const ingKey = item.ingredientId
          ? `id-${item.ingredientId}`
          : `name-${(item.ingredientName || '').trim().toLowerCase()}`;
        if (!byIngredient[ingKey]) {
          byIngredient[ingKey] = {
            id: item.ingredientId || ingKey,
            name: item.ingredientName || item.ingredient?.name || 'Bahan',
            category: cat,
            unit: item.ingredient?.unit || 'item',
            qty: 0,
            amount: 0,
          };
        }
        byIngredient[ingKey].qty += item.qty;
        byIngredient[ingKey].amount += item.subtotal;
      });
    });

    // Tren harian
    const dailyMap = new Map();
    for (let i = days - 1; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const dateStr = d.toISOString().slice(0, 10);
      dailyMap.set(dateStr, { date: dateStr, count: 0, amount: 0 });
    }

    purchases.forEach((p) => {
      const dStr = p.purchaseDate.toISOString().slice(0, 10);
      if (dailyMap.has(dStr)) {
        const item = dailyMap.get(dStr);
        item.count += 1;
        item.amount += p.total;
      }
    });

    const topIngredients = Object.values(byIngredient)
      .sort((a, b) => b.amount - a.amount)
      .slice(0, 5);

    return res.json({
      success: true,
      data: {
        days,
        totalSpent,
        txCount,
        byCategory,
        daily: Array.from(dailyMap.values()),
        topIngredients,
        recentPurchases: purchases.slice(0, 5),
      },
    });
  } catch (error) {
    console.error('Error getPurchaseSummary:', error);
    return res.status(500).json({ success: false, message: 'Gagal mengambil ringkasan pembelian.', error: error.message });
  }
}
