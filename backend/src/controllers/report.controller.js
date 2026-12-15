/**
 * Controller Laporan & Metrik Dashboard
 * Mengonsolidasikan metrik untuk Owner Dashboard dan Kitchen Dashboard
 */
import prisma from '../config/database.js';

export const KITCHEN_ACTIVE_STATUSES = [
  'DP Diterima & Masuk Antrean',
  'Sedang Dipersiapkan',
  'Menunggu Jemputan',
];

/**
 * Ringkasan Dasbor Tim Dapur
 */
export async function getKitchenReport(req, res) {
  try {
    // Ambil semua order yang relevan (bukan Menunggu Konfirmasi & bukan Dibatalkan)
    const confirmedOrders = await prisma.order.findMany({
      where: {
        isActive: true,
        status: {
          notIn: ['Menunggu Konfirmasi & DP', 'Dibatalkan'],
        },
      },
      include: {
        items: true,
      },
    });

    let queueCount = 0;
    let cookingCount = 0;
    let waitingPickupCount = 0;
    let totalActivePortions = 0;

    confirmedOrders.forEach((o) => {
      if (o.status === 'DP Diterima & Masuk Antrean') queueCount++;
      if (o.status === 'Sedang Dipersiapkan') cookingCount++;
      if (o.status === 'Menunggu Jemputan') waitingPickupCount++;

      if (KITCHEN_ACTIVE_STATUSES.includes(o.status)) {
        const portions = (o.items || []).reduce((acc, l) => acc + (l.qty || 0), 0);
        totalActivePortions += portions;
      }
    });

    return res.json({
      success: true,
      data: {
        totalIncoming: queueCount + cookingCount + waitingPickupCount,
        cooking: cookingCount,
        waitingPickup: waitingPickupCount,
        waitingQueue: queueCount,
        totalPortions: totalActivePortions,
      },
    });
  } catch (error) {
    console.error('Error getKitchenReport:', error);
    return res.status(500).json({ success: false, message: 'Gagal mengambil metrik dapur.', error: error.message });
  }
}

/**
 * Laporan Terpadu Dasbor Pemilik
 */
export async function getOwnerReport(req, res) {
  try {
    const days = parseInt(req.query.days, 10) || 30;
    const sinceDate = new Date();
    sinceDate.setDate(sinceDate.getDate() - (days - 1));
    sinceDate.setHours(0, 0, 0, 0);

    const [orders, purchases, ingredients] = await Promise.all([
      prisma.order.findMany({
        where: { isActive: true, createdAt: { gte: sinceDate } },
        include: { items: true },
      }),
      prisma.purchase.findMany({
        where: { purchaseDate: { gte: sinceDate } },
        include: { items: { include: { ingredient: true } } },
      }),
      prisma.ingredient.findMany(),
    ]);

    const activeOrders = orders.filter((o) => o.status !== 'Dibatalkan');
    const totalRevenue = activeOrders.reduce((sum, o) => sum + o.total, 0);
    const totalExpense = purchases.reduce((sum, p) => sum + p.total, 0);
    const netProfit = totalRevenue - totalExpense;

    const lowStockCount = ingredients.filter((i) => Number(i.currentStock) <= Number(i.minStock)).length;

    return res.json({
      success: true,
      data: {
        days,
        financials: {
          totalRevenue,
          totalExpense,
          netProfit,
        },
        orders: {
          total: orders.length,
          active: activeOrders.length,
          completed: orders.filter((o) => o.status === 'Selesai').length,
          cancelled: orders.filter((o) => o.status === 'Dibatalkan').length,
        },
        purchases: {
          totalCount: purchases.length,
          totalSpent: totalExpense,
        },
        inventory: {
          totalItems: ingredients.length,
          lowStockCount,
        },
      },
    });
  } catch (error) {
    console.error('Error getOwnerReport:', error);
    return res.status(500).json({ success: false, message: 'Gagal membuat laporan.', error: error.message });
  }
}
