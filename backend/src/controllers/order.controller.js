/**
 * Controller Pesanan (Orders)
 * Mengelola pembuatan pesanan, pelacakan, daftar, dan pembaruan status
 */
import prisma from '../config/database.js';
import { generateOrderCode } from '../utils/generateOrderId.js';

/**
 * Buat pesanan baru (Customer / Public)
 */
export async function createOrder(req, res) {
  try {
    const {
      customerName: directName,
      customerPhone: directPhone,
      customer,
      items,
      orderDate,
      notes = '',
      pickup = 'Ambil Sendiri di Dapur / Outlet Nasi Kampus Samarinda',
    } = req.body;

    const customerName = (directName || customer?.name || '').trim();
    const customerPhone = (directPhone || customer?.phone || '').trim();

    if (!customerName) {
      return res.status(400).json({ success: false, message: 'Nama pelanggan wajib diisi.' });
    }
    if (!customerPhone) {
      return res.status(400).json({ success: false, message: 'Nomor WhatsApp pelanggan wajib diisi.' });
    }
    if (!Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ success: false, message: 'Item pesanan tidak boleh kosong.' });
    }

    // Ambil data produk untuk validasi harga & stok/nama
    const productIdsOrSlugs = items.map((i) => i.id || i.productId);
    const productsInDb = await prisma.product.findMany({
      where: {
        OR: [
          { slug: { in: productIdsOrSlugs.map(String) } },
          { id: { in: productIdsOrSlugs.filter((x) => typeof x === 'number') } },
        ],
      },
    });

    const productMap = new Map();
    productsInDb.forEach((p) => {
      productMap.set(p.slug, p);
      productMap.set(p.id, p);
    });

    const validatedLines = [];
    for (const item of items) {
      const p = productMap.get(item.id || item.productId);
      if (!p) {
        return res.status(400).json({
          success: false,
          message: `Produk dengan ID "${item.id || item.productId}" tidak ditemukan.`,
        });
      }
      const qty = Math.max(1, parseInt(item.qty, 10) || 1);
      validatedLines.push({
        productId: p.id,
        productName: p.name,
        category: p.category,
        unitPrice: p.price,
        qty,
      });
    }

    const total = validatedLines.reduce((acc, l) => acc + l.unitPrice * l.qty, 0);
    const orderCode = generateOrderCode();
    const parsedOrderDate = new Date(orderDate);

    const initialStatus = 'Menunggu Konfirmasi & DP';
    const initialNote = 'Pesanan dibuat di website. Menunggu konfirmasi ketersediaan & pembayaran DP melalui WhatsApp.';

    // Simpan order, item, dan riwayat dalam satu transaksi
    const newOrder = await prisma.order.create({
      data: {
        orderCode,
        customerName,
        customerPhone,
        orderDate: isNaN(parsedOrderDate.getTime()) ? new Date() : parsedOrderDate,
        status: initialStatus,
        total,
        pickup,
        notes: (notes || '').slice(0, 300),
        items: {
          create: validatedLines.map((l) => ({
            productId: l.productId,
            productName: l.productName,
            category: l.category,
            unitPrice: l.unitPrice,
            qty: l.qty,
          })),
        },
        history: {
          create: {
            status: initialStatus,
            note: initialNote,
          },
        },
      },
      include: {
        items: {
          include: {
            product: {
              select: {
                slug: true,
                packaging: true,
                items: true,
                description: true,
              },
            },
          },
        },
        history: {
          orderBy: { createdAt: 'desc' },
        },
      },
    });

    return res.status(201).json({
      success: true,
      message: 'Pesanan berhasil dibuat.',
      data: newOrder,
    });
  } catch (error) {
    console.error('Error createOrder:', error);
    return res.status(500).json({ success: false, message: 'Gagal membuat pesanan.', error: error.message });
  }
}

/**
 * Lacak pesanan berdasarkan query (Order Code atau No HP) (Public)
 */
export async function trackOrder(req, res) {
  try {
    const { q } = req.query;
    const term = (q || '').trim();
    if (!term) {
      return res.json({ success: true, data: [] });
    }

    const digits = term.replace(/\D/g, '');
    const whereConditions = [
      { orderCode: { contains: term } },
    ];

    if (digits.length >= 4) {
      whereConditions.push({ customerPhone: { contains: digits } });
    }

    const orders = await prisma.order.findMany({
      where: {
        isActive: true,
        OR: whereConditions,
      },
      include: {
        items: {
          include: {
            product: {
              select: {
                slug: true,
                packaging: true,
                items: true,
                description: true,
              },
            },
          },
        },
        history: {
          orderBy: { createdAt: 'desc' },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    return res.json({ success: true, data: orders });
  } catch (error) {
    console.error('Error trackOrder:', error);
    return res.status(500).json({ success: false, message: 'Gagal melacak pesanan.', error: error.message });
  }
}

/**
 * Ambil detail pesanan berdasarkan kode pesanan (Public)
 */
export async function getOrder(req, res) {
  try {
    const { code } = req.params;
    const order = await prisma.order.findFirst({
      where: {
        orderCode: code,
        isActive: true,
      },
      include: {
        items: {
          include: {
            product: {
              select: {
                slug: true,
                packaging: true,
                items: true,
                description: true,
              },
            },
          },
        },
        history: {
          orderBy: { createdAt: 'desc' },
        },
      },
    });

    if (!order) {
      return res.status(404).json({ success: false, message: `Pesanan "${code}" tidak ditemukan.` });
    }

    return res.json({ success: true, data: order });
  } catch (error) {
    console.error('Error getOrder:', error);
    return res.status(500).json({ success: false, message: 'Gagal mengambil detail pesanan.', error: error.message });
  }
}

/**
 * Ambil daftar pesanan (Authenticated - Admin, Owner, Kitchen)
 */
export async function getOrders(req, res) {
  try {
    const { q, status, from, to, date, page = 1, limit = 50 } = req.query;
    const role = req.user?.role;

    const where = {
      isActive: true,
    };

    // Khusus dapur: tidak boleh melihat pesanan Menunggu Konfirmasi & DP atau Dibatalkan jika tidak diminta spesifik
    if (role === 'kitchen') {
      const KITCHEN_ACTIVE = ['DP Diterima & Masuk Antrean', 'Sedang Dipersiapkan', 'Menunggu Jemputan'];
      if (!status || status === 'active') {
        where.status = { in: KITCHEN_ACTIVE };
      } else if (status !== 'all') {
        where.status = status;
      } else {
        where.status = { notIn: ['Menunggu Konfirmasi & DP', 'Dibatalkan'] };
      }
    } else if (status && status !== 'all') {
      where.status = status;
    }

    if (q) {
      const term = q.trim();
      where.OR = [
        { orderCode: { contains: term } },
        { customerName: { contains: term } },
        { customerPhone: { contains: term } },
      ];
    }

    if (from || to) {
      where.createdAt = {};
      if (from) where.createdAt.gte = new Date(from);
      if (to) {
        const toDate = new Date(to);
        toDate.setHours(23, 59, 59, 999);
        where.createdAt.lte = toDate;
      }
    }

    if (date) {
      const targetDate = new Date(date);
      where.orderDate = targetDate;
    }

    const skip = (Math.max(1, parseInt(page, 10)) - 1) * parseInt(limit, 10);
    const take = Math.min(100, Math.max(1, parseInt(limit, 10)));

    const [total, orders] = await Promise.all([
      prisma.order.count({ where }),
      prisma.order.findMany({
        where,
        include: {
          items: {
            include: {
              product: {
                select: {
                  slug: true,
                  packaging: true,
                  items: true,
                  description: true,
                },
              },
            },
          },
          history: {
            orderBy: { createdAt: 'desc' },
          },
        },
        orderBy: role === 'kitchen' ? [{ orderDate: 'asc' }, { createdAt: 'asc' }] : { createdAt: 'desc' },
        skip,
        take,
      }),
    ]);

    return res.json({
      success: true,
      data: orders,
      meta: {
        total,
        page: parseInt(page, 10),
        limit: take,
        totalPages: Math.ceil(total / take),
      },
    });
  } catch (error) {
    console.error('Error getOrders:', error);
    return res.status(500).json({ success: false, message: 'Gagal mengambil daftar pesanan.', error: error.message });
  }
}

async function findActiveOrder(id) {
  const orderId = isNaN(Number(id)) ? null : parseInt(id, 10);
  return prisma.order.findFirst({
    where: {
      isActive: true,
      OR: [
        ...(orderId ? [{ id: orderId }] : []),
        { orderCode: id },
      ],
    },
  });
}

/**
 * Perbarui status pesanan (Authenticated - Admin / Owner / Kitchen)
 */
export async function updateOrderStatus(req, res) {
  try {
    const { id } = req.params;
    const { status: newStatus, dpAmount, dpNotes, note: customNote } = req.body;
    const role = req.user?.role;
    const userName = req.user?.name || 'Staff';

    const order = await findActiveOrder(id);

    if (!order) {
      return res.status(404).json({ success: false, message: `Pesanan "${id}" tidak ditemukan.` });
    }

    // Role Owner hanya berwenang melihat (read-only), tidak boleh mengubah status pesanan
    if (role === 'owner') {
      return res.status(403).json({
        success: false,
        message: 'Pemilik (Owner) hanya memiliki akses lihat (read-only) untuk pesanan. Konfirmasi dan perubahan status hanya dapat dilakukan oleh Admin.',
      });
    }

    // Role Kitchen hanya boleh ubah ke 'Sedang Dipersiapkan' atau 'Menunggu Jemputan'
    if (role === 'kitchen') {
      const ALLOWED_KITCHEN = ['Sedang Dipersiapkan', 'Menunggu Jemputan'];
      if (!ALLOWED_KITCHEN.includes(newStatus)) {
        return res.status(403).json({
          success: false,
          message: `Tim Dapur hanya berwenang mengubah status ke "Sedang Dipersiapkan" atau "Menunggu Jemputan".`,
        });
      }
    }

    let note = customNote || `Status diperbarui menjadi "${newStatus}" oleh ${userName} (${role}).`;
    let storedDpNotes = null;

    if (dpNotes) {
      if (typeof dpNotes === 'object') {
        storedDpNotes = JSON.stringify(dpNotes);
        note = dpNotes.summary || note;
      } else {
        storedDpNotes = dpNotes;
        try {
          const parsed = JSON.parse(dpNotes);
          if (parsed?.summary) note = parsed.summary;
        } catch {
          note = dpNotes;
        }
      }
    }

    const updateData = {
      status: newStatus,
    };
    if (dpAmount !== undefined && dpAmount !== null && dpAmount !== '') {
      updateData.dpAmount = parseInt(dpAmount, 10);
    }
    if (storedDpNotes) {
      updateData.dpNotes = storedDpNotes;
    }

    const updated = await prisma.$transaction(async (tx) => {
      await tx.orderHistory.create({
        data: {
          orderId: order.id,
          status: newStatus,
          note,
        },
      });

      return tx.order.update({
        where: { id: order.id },
        data: updateData,
        include: {
          items: {
            include: {
              product: {
                select: {
                  slug: true,
                  packaging: true,
                  items: true,
                  description: true,
                },
              },
            },
          },
          history: {
            orderBy: { createdAt: 'desc' },
          },
        },
      });
    });

    return res.json({
      success: true,
      message: `Status pesanan berhasil diperbarui menjadi "${newStatus}".`,
      data: updated,
    });
  } catch (error) {
    console.error('Error updateOrderStatus:', error);
    return res.status(500).json({ success: false, message: 'Gagal memperbarui status pesanan.', error: error.message });
  }
}

/**
 * Ringkasan Pesanan untuk Dashboard Owner
 */
export async function getOrderSummary(req, res) {
  try {
    const days = parseInt(req.query.days, 10) || 7;
    const sinceDate = new Date();
    sinceDate.setDate(sinceDate.getDate() - (days - 1));
    sinceDate.setHours(0, 0, 0, 0);

    const orders = await prisma.order.findMany({
      where: {
        isActive: true,
        createdAt: { gte: sinceDate },
      },
      include: {
        items: true,
      },
      orderBy: { createdAt: 'desc' },
    });

    const active = orders.filter((o) => o.status !== 'Dibatalkan');
    const byStatus = {};
    orders.forEach((o) => {
      byStatus[o.status] = (byStatus[o.status] || 0) + 1;
    });

    // Tren harian
    const dailyMap = new Map();
    for (let i = days - 1; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const dateStr = d.toISOString().slice(0, 10);
      dailyMap.set(dateStr, { date: dateStr, orders: 0, value: 0 });
    }

    orders.forEach((o) => {
      const dStr = o.createdAt.toISOString().slice(0, 10);
      if (dailyMap.has(dStr)) {
        const item = dailyMap.get(dStr);
        item.orders += 1;
        if (o.status !== 'Dibatalkan') {
          item.value += o.total;
        }
      }
    });

    const byCategory = { 'nasi-box': { qty: 0, value: 0 }, 'snack-box': { qty: 0, value: 0 } };
    const byProduct = {};

    active.forEach((o) => {
      (o.items || []).forEach((item) => {
        const cat = item.category || 'nasi-box';
        if (!byCategory[cat]) byCategory[cat] = { qty: 0, value: 0 };
        byCategory[cat].qty += item.qty;
        byCategory[cat].value += item.qty * item.unitPrice;

        if (!byProduct[item.productId]) {
          byProduct[item.productId] = {
            productId: item.productId,
            name: item.productName,
            qty: 0,
            value: 0,
          };
        }
        byProduct[item.productId].qty += item.qty;
        byProduct[item.productId].value += item.qty * item.unitPrice;
      });
    });

    const estimatedValue = active.reduce((sum, o) => sum + o.total, 0);
    const totalPortions = active.reduce((sum, o) => sum + (o.items || []).reduce((a, b) => a + b.qty, 0), 0);

    return res.json({
      success: true,
      data: {
        days,
        totalOrders: orders.length,
        pending: byStatus['Menunggu Konfirmasi & DP'] || 0,
        inProgress:
          (byStatus['DP Diterima & Masuk Antrean'] || 0) +
          (byStatus['Sedang Dipersiapkan'] || 0) +
          (byStatus['Menunggu Jemputan'] || 0),
        completed: byStatus['Selesai'] || 0,
        cancelled: byStatus['Dibatalkan'] || 0,
        estimatedValue,
        averageValue: active.length ? Math.round(estimatedValue / active.length) : 0,
        totalPortions,
        byStatus,
        daily: Array.from(dailyMap.values()),
        byCategory,
        topProducts: Object.values(byProduct).sort((a, b) => b.qty - a.qty).slice(0, 5),
        latest: orders.slice(0, 6),
      },
    });
  } catch (error) {
    console.error('Error getOrderSummary:', error);
    return res.status(500).json({ success: false, message: 'Gagal mengambil ringkasan pesanan.', error: error.message });
  }
}

/**
 * Soft delete / nonaktifkan pesanan oleh Admin
 * Data tetap tersimpan di database (is_active = false), hanya disembunyikan dari tampilan website
 */
export async function deactivateOrder(req, res) {
  try {
    const { id } = req.params;
    const role = req.user?.role;
    const userName = req.user?.name || 'Admin';

    if (role !== 'admin') {
      return res.status(403).json({
        success: false,
        message: 'Hanya Admin yang dapat menonaktifkan atau menghapus pesanan dari tampilan website.',
      });
    }

    const order = await findActiveOrder(id);
    if (!order) {
      return res.status(404).json({ success: false, message: `Pesanan "${id}" tidak ditemukan.` });
    }

    await prisma.$transaction(async (tx) => {
      await tx.orderHistory.create({
        data: {
          orderId: order.id,
          status: order.status,
          note: `Pesanan dinonaktifkan (dihapus dari tampilan website) oleh ${userName}.`,
        },
      });

      await tx.order.update({
        where: { id: order.id },
        data: { isActive: false },
      });
    });

    return res.json({
      success: true,
      message: `Pesanan "${order.orderCode}" berhasil dinonaktifkan dan dihapus dari tampilan website.`,
    });
  } catch (error) {
    console.error('Error deactivateOrder:', error);
    return res.status(500).json({ success: false, message: 'Gagal menonaktifkan pesanan.', error: error.message });
  }
}
