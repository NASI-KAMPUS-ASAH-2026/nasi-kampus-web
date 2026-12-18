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

/**
 * Laporan AI Sales Reporting (terhubung ke Python FastAPI Service)
 */
export async function getAiSalesReport(req, res) {
  try {
    const periodType = req.query.period_type === 'yearly' ? 'yearly' : 'monthly';
    const now = new Date();
    const year = Math.min(2100, Math.max(2000, parseInt(req.query.year, 10) || now.getFullYear()));
    const month = periodType === 'monthly'
      ? Math.min(12, Math.max(1, parseInt(req.query.month, 10) || (now.getMonth() + 1)))
      : null;

    // Rentang query mencakup periode berjalan + 1 periode sebelumnya untuk perbandingan growth
    const startDate = periodType === 'monthly'
      ? new Date(Date.UTC(year, month - 2, 1))
      : new Date(Date.UTC(year - 1, 0, 1));
    const endDate = periodType === 'monthly'
      ? new Date(Date.UTC(year, month, 1))
      : new Date(Date.UTC(year + 1, 0, 1));

    const orders = await prisma.order.findMany({
      where: {
        orderDate: {
          gte: startDate,
          lt: endDate,
        },
      },
      include: {
        items: true,
      },
      orderBy: { orderDate: 'asc' },
    });

    const records = [];
    for (const order of orders) {
      const orderId = String(order.orderCode || order.id);
      const orderDate = order.orderDate.toISOString().slice(0, 10);
      if (Array.isArray(order.items) && order.items.length > 0) {
        for (const item of order.items) {
          records.push({
            order_id: orderId,
            order_date: orderDate,
            status: order.status,
            qty: Number(item.qty) || 0,
            unit_price: Number(item.unitPrice) || 0,
          });
        }
      } else {
        records.push({
          order_id: orderId,
          order_date: orderDate,
          status: order.status,
          qty: 0,
          unit_price: 0,
        });
      }
    }

    const aiBaseUrl = process.env.AI_REPORT_API_URL || process.env.AI_REPORTING_URL || 'http://127.0.0.1:8000';
    let aiRes;
    try {
      aiRes = await fetch(`${aiBaseUrl}/api/v1/reports`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          period_type: periodType,
          year,
          ...(periodType === 'monthly' ? { month } : {}),
          records,
        }),
      });
    } catch (connErr) {
      return res.status(503).json({
        success: false,
        message: 'Layanan AI Sales Reporting (FastAPI port 8000) belum aktif. Pastikan server Python FastAPI sudah dijalankan.',
        error: connErr.message,
      });
    }

    const aiJson = await aiRes.json().catch(() => ({}));
    if (!aiRes.ok) {
      return res.status(aiRes.status).json({
        success: false,
        message: aiJson?.detail || 'Gagal memproses laporan di layanan AI Sales Reporting.',
      });
    }

    return res.json({
      success: true,
      data: aiJson,
    });
  } catch (error) {
    console.error('Error getAiSalesReport:', error);
    return res.status(500).json({ success: false, message: 'Gagal membuat laporan AI Sales Reporting.', error: error.message });
  }
}
