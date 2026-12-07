/**
 * Controller Produk
 * Menangani CRUD produk menu Nasi Kampus
 */
import prisma from '../config/database.js';

/**
 * Mendapatkan daftar semua produk
 * Query params: category, available, search
 * @param {import('express').Request} req
 * @param {import('express').Response} res
 */
export async function getProducts(req, res) {
  try {
    const { category, available, search } = req.query;

    /** @type {import('@prisma/client').Prisma.ProductWhereInput} */
    const where = {};

    if (category) {
      where.category = category;
    }

    if (available !== undefined) {
      where.available = available === 'true';
    }

    if (search) {
      where.name = { contains: search };
    }

    const products = await prisma.product.findMany({
      where,
      orderBy: [{ category: 'asc' }, { price: 'asc' }],
    });

    return res.json({
      success: true,
      data: products,
    });
  } catch (error) {
    console.error('[ProductController.getProducts]', error);
    return res.status(500).json({
      success: false,
      message: 'Gagal mengambil data produk.',
    });
  }
}

/**
 * Mendapatkan detail produk berdasarkan slug
 * @param {import('express').Request} req
 * @param {import('express').Response} res
 */
export async function getProduct(req, res) {
  try {
    const { slug } = req.params;

    const product = await prisma.product.findUnique({
      where: { slug },
    });

    if (!product) {
      return res.status(404).json({
        success: false,
        message: 'Produk tidak ditemukan.',
      });
    }

    return res.json({
      success: true,
      data: product,
    });
  } catch (error) {
    console.error('[ProductController.getProduct]', error);
    return res.status(500).json({
      success: false,
      message: 'Gagal mengambil data produk.',
    });
  }
}

/**
 * Membuat produk baru (owner only)
 * @param {import('express').Request} req
 * @param {import('express').Response} res
 */
export async function createProduct(req, res) {
  try {
    const {
      slug, name, category, price, packaging,
      bestSeller, featured, available, items, description, alt,
    } = req.body;

    const data = {
      slug,
      name,
      category,
      price: parseInt(price, 10),
      packaging: packaging || null,
      bestSeller: bestSeller === 'true' || bestSeller === true,
      featured: featured === 'true' || featured === true,
      available: available !== 'false' && available !== false,
      items: items ? (typeof items === 'string' ? JSON.parse(items) : items) : null,
      description: description || null,
      alt: alt || null,
    };

    // Handle upload gambar via multer
    if (req.file) {
      data.image = `/uploads/products/${req.file.filename}`;
    }

    const product = await prisma.product.create({ data });

    return res.status(201).json({
      success: true,
      message: 'Produk berhasil ditambahkan.',
      data: product,
    });
  } catch (error) {
    console.error('[ProductController.createProduct]', error);

    if (error.code === 'P2002') {
      return res.status(409).json({
        success: false,
        message: 'Slug produk sudah digunakan.',
      });
    }

    return res.status(500).json({
      success: false,
      message: 'Gagal menambahkan produk.',
    });
  }
}

/**
 * Mengupdate produk berdasarkan id (owner only)
 * @param {import('express').Request} req
 * @param {import('express').Response} res
 */
export async function updateProduct(req, res) {
  try {
    const { id } = req.params;

    const existing = await prisma.product.findUnique({
      where: { id: parseInt(id, 10) },
    });

    if (!existing) {
      return res.status(404).json({
        success: false,
        message: 'Produk tidak ditemukan.',
      });
    }

    const {
      slug, name, category, price, packaging,
      bestSeller, featured, available, items, description, alt,
    } = req.body;

    const data = {};

    if (slug !== undefined) data.slug = slug;
    if (name !== undefined) data.name = name;
    if (category !== undefined) data.category = category;
    if (price !== undefined) data.price = parseInt(price, 10);
    if (packaging !== undefined) data.packaging = packaging || null;
    if (bestSeller !== undefined) data.bestSeller = bestSeller === 'true' || bestSeller === true;
    if (featured !== undefined) data.featured = featured === 'true' || featured === true;
    if (available !== undefined) data.available = available === 'true' || available === true;
    if (items !== undefined) data.items = typeof items === 'string' ? JSON.parse(items) : items;
    if (description !== undefined) data.description = description || null;
    if (alt !== undefined) data.alt = alt || null;

    // Handle upload gambar via multer
    if (req.file) {
      data.image = `/uploads/products/${req.file.filename}`;
    }

    const product = await prisma.product.update({
      where: { id: parseInt(id, 10) },
      data,
    });

    return res.json({
      success: true,
      message: 'Produk berhasil diperbarui.',
      data: product,
    });
  } catch (error) {
    console.error('[ProductController.updateProduct]', error);

    if (error.code === 'P2002') {
      return res.status(409).json({
        success: false,
        message: 'Slug produk sudah digunakan.',
      });
    }

    return res.status(500).json({
      success: false,
      message: 'Gagal memperbarui produk.',
    });
  }
}

/**
 * Soft delete produk — set available = false
 * @param {import('express').Request} req
 * @param {import('express').Response} res
 */
export async function deleteProduct(req, res) {
  try {
    const { id } = req.params;

    const existing = await prisma.product.findUnique({
      where: { id: parseInt(id, 10) },
    });

    if (!existing) {
      return res.status(404).json({
        success: false,
        message: 'Produk tidak ditemukan.',
      });
    }

    await prisma.product.update({
      where: { id: parseInt(id, 10) },
      data: { available: false },
    });

    return res.json({
      success: true,
      message: 'Produk berhasil dinonaktifkan.',
    });
  } catch (error) {
    console.error('[ProductController.deleteProduct]', error);
    return res.status(500).json({
      success: false,
      message: 'Gagal menghapus produk.',
    });
  }
}
