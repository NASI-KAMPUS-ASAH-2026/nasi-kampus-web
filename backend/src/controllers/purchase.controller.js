/**
 * Controller Transaksi Pembelian Bahan Baku (Purchases)
 * Mengelola pencatatan belanja, akumulasi stok otomatis, dan ringkasan pengeluaran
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

    // Tim dapur hanya melihat transaksi buatannya sendiri
    if (role === 'kitchen') {
      where.createdById = userId;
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
 * Buat transaksi pembelian baru multi-item
 * Otomatis menambahkan stok ke setiap master bahan yang dibeli
 */
export async function createPurchase(req, res) {
  try {
    const { purchaseDate, supplier, items, notes = '' } = req.body;
    const userId = req.user.id;

    if (!purchaseDate) {
      return res.status(400).json({ success: false, message: 'Tanggal pembelian wajib diisi.' });
    }
    const trimmedSupplier = (supplier || '').trim();
    if (!trimmedSupplier) {
      return res.status(400).json({ success: false, message: 'Nama toko/supplier wajib diisi.' });
    }
    if (!Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ success: false, message: 'Item pembelian tidak boleh kosong.' });
    }

    // Validasi item dan cegah duplikat ID bahan dalam 1 transaksi
    const ingredientIds = items.map((i) => i.ingredientId);
    if (new Set(ingredientIds).size !== ingredientIds.length) {
      return res.status(400).json({
        success: false,
        message: 'Terdapat bahan duplikat dalam satu transaksi. Gabungkan jumlahnya dalam satu baris.',
      });
    }

    const ingredients = await prisma.ingredient.findMany({
      where: { id: { in: ingredientIds } },
    });
    const ingMap = new Map(ingredients.map((ing) => [ing.id, ing]));

    const validatedItems = [];
    let grandTotal = 0;

    for (const item of items) {
      const ing = ingMap.get(item.ingredientId);
      if (!ing) {
        return res.status(400).json({
          success: false,
          message: `Bahan dengan ID "${item.ingredientId}" tidak ditemukan.`,
        });
      }

      const qty = parseFloat(item.qty);
      if (isNaN(qty) || qty <= 0) {
        return res.status(400).json({
          success: false,
          message: `Jumlah untuk bahan "${ing.name}" harus lebih besar dari 0.`,
        });
      }

      const unitPrice = parseInt(item.unitPrice, 10);
      if (isNaN(unitPrice) || unitPrice < 0) {
        return res.status(400).json({
          success: false,
          message: `Harga satuan untuk bahan "${ing.name}" tidak boleh negatif.`,
        });
      }

      const subtotal = Math.round(qty * unitPrice);
      grandTotal += subtotal;

      validatedItems.push({
        ingredientId: ing.id,
        qty,
        unitPrice,
        subtotal,
      });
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

    // Eksekusi transaksi database: simpan transaksi & update stok bahan
    const result = await prisma.$transaction(async (tx) => {
      const newPurchase = await tx.purchase.create({
        data: {
          purchaseCode,
          purchaseDate: pDate,
          supplier: trimmedSupplier,
          total: grandTotal,
          notes: (notes || '').trim(),
          createdById: userId,
          items: {
            create: validatedItems.map((item) => ({
              ingredientId: item.ingredientId,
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

      // Tambahkan stok pada master bahan
      for (const item of validatedItems) {
        await tx.ingredient.update({
          where: { id: item.ingredientId },
          data: {
            currentStock: { increment: item.qty },
          },
        });
      }

      return newPurchase;
    });

    return res.status(201).json({
      success: true,
      message: 'Transaksi pembelian berhasil dicatat dan stok telah ditambahkan.',
      data: result,
    });
  } catch (error) {
    console.error('Error createPurchase:', error);
    return res.status(500).json({ success: false, message: 'Gagal mencatat pembelian.', error: error.message });
  }
}

/**
 * Edit transaksi pembelian dengan koreksi delta stok otomatis
 */
export async function updatePurchase(req, res) {
  try {
    const { id } = req.params;
    const pId = parseInt(id, 10);
    const { purchaseDate, supplier, items, notes } = req.body;
    const currentUser = req.user;

    const oldPurchase = await prisma.purchase.findUnique({
      where: { id: pId },
      include: { items: true, createdBy: true },
    });

    if (!oldPurchase) {
      return res.status(404).json({ success: false, message: 'Transaksi pembelian tidak ditemukan.' });
    }

    // Role check: Tim Dapur hanya boleh mengedit buatannya sendiri
    if (currentUser.role === 'kitchen' && oldPurchase.createdById !== currentUser.id) {
      return res.status(403).json({
        success: false,
        message: 'Tim Dapur hanya berwenang mengedit transaksi pembelian yang dibuatnya sendiri.',
      });
    }

    if (!purchaseDate) {
      return res.status(400).json({ success: false, message: 'Tanggal pembelian wajib diisi.' });
    }
    const trimmedSupplier = (supplier || '').trim();
    if (!trimmedSupplier) {
      return res.status(400).json({ success: false, message: 'Nama supplier wajib diisi.' });
    }
    if (!Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ success: false, message: 'Item pembelian tidak boleh kosong.' });
    }

    const ingredientIds = items.map((i) => i.ingredientId);
    if (new Set(ingredientIds).size !== ingredientIds.length) {
      return res.status(400).json({
        success: false,
        message: 'Terdapat bahan duplikat dalam transaksi.',
      });
    }

    const ingredients = await prisma.ingredient.findMany({
      where: { id: { in: ingredientIds } },
    });
    const ingMap = new Map(ingredients.map((ing) => [ing.id, ing]));

    const validatedItems = [];
    let grandTotal = 0;

    for (const item of items) {
      const ing = ingMap.get(item.ingredientId);
      if (!ing) {
        return res.status(400).json({
          success: false,
          message: `Bahan dengan ID "${item.ingredientId}" tidak valid.`,
        });
      }
      const qty = parseFloat(item.qty);
      const unitPrice = parseInt(item.unitPrice, 10);
      const subtotal = Math.round(qty * unitPrice);
      grandTotal += subtotal;

      validatedItems.push({
        ingredientId: ing.id,
        qty,
        unitPrice,
        subtotal,
      });
    }

    // Koreksi stok delta dalam transaksi
    const result = await prisma.$transaction(async (tx) => {
      // 1. Revert stok lama
      for (const oldItem of oldPurchase.items) {
        await tx.ingredient.update({
          where: { id: oldItem.ingredientId },
          data: {
            currentStock: { decrement: oldItem.qty },
          },
        });
      }

      // 2. Hapus items lama
      await tx.purchaseItem.deleteMany({
        where: { purchaseId: pId },
      });

      // 3. Terapkan stok baru
      for (const newItem of validatedItems) {
        await tx.ingredient.update({
          where: { id: newItem.ingredientId },
          data: {
            currentStock: { increment: newItem.qty },
          },
        });
      }

      // 4. Update transaksi & buat items baru
      return tx.purchase.update({
        where: { id: pId },
        data: {
          purchaseDate: new Date(purchaseDate),
          supplier: trimmedSupplier,
          total: grandTotal,
          notes: (notes || '').trim(),
          items: {
            create: validatedItems.map((item) => ({
              ingredientId: item.ingredientId,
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
      message: 'Transaksi pembelian berhasil diperbarui dan stok telah disesuaikan.',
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
        const cat = item.ingredient.category || 'Lainnya';
        if (!byCategory[cat]) byCategory[cat] = { amount: 0, count: 0 };
        byCategory[cat].amount += item.subtotal;
        byCategory[cat].count += item.qty;

        if (!byIngredient[item.ingredientId]) {
          byIngredient[item.ingredientId] = {
            id: item.ingredientId,
            name: item.ingredient.name,
            category: cat,
            unit: item.ingredient.unit,
            qty: 0,
            amount: 0,
          };
        }
        byIngredient[item.ingredientId].qty += item.qty;
        byIngredient[item.ingredientId].amount += item.subtotal;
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
