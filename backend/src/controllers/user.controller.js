/**
 * Controller Manajemen Akun (Users)
 * Khusus Owner untuk mengelola akun Admin dan Tim Dapur
 */
import bcrypt from 'bcryptjs';
import { Prisma } from '@prisma/client';
import prisma from '../config/database.js';

const MANAGED_ROLES = ['admin', 'kitchen'];

function formatUserRow(row) {
  if (!row) return null;
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    role: row.role,
    isActive: Boolean(row.isActive),
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  };
}

/**
 * Ambil daftar akun Admin dan Tim Dapur
 */
export async function getUsers(req, res) {
  try {
    const { q, role, status } = req.query;

    const conditions = [];
    if (role && MANAGED_ROLES.includes(role)) {
      conditions.push(Prisma.sql`role = ${role}`);
    } else {
      conditions.push(Prisma.sql`role IN ('admin', 'kitchen')`);
    }

    if (status === 'active') {
      conditions.push(Prisma.sql`is_active = 1`);
    } else if (status === 'inactive') {
      conditions.push(Prisma.sql`is_active = 0`);
    }

    if (q && String(q).trim()) {
      const pattern = `%${String(q).trim()}%`;
      conditions.push(Prisma.sql`(name LIKE ${pattern} OR email LIKE ${pattern})`);
    }

    const whereClause = Prisma.sql`WHERE ${Prisma.join(conditions, ' AND ')}`;
    const rows = await prisma.$queryRaw`
      SELECT id, name, email, role, is_active AS isActive, created_at AS createdAt, updated_at AS updatedAt
      FROM users
      ${whereClause}
      ORDER BY created_at DESC, id DESC
    `;

    return res.json({ success: true, data: rows.map(formatUserRow) });
  } catch (error) {
    console.error('Error getUsers:', error);
    return res.status(500).json({
      success: false,
      message: 'Gagal mengambil daftar akun.',
      error: error.message,
    });
  }
}

/**
 * Buat akun baru khusus Admin atau Tim Dapur (Owner only)
 */
export async function createUser(req, res) {
  try {
    const { name, email, password, role } = req.body;
    const trimmedName = String(name || '').trim();
    const normalizedEmail = String(email || '').trim().toLowerCase();

    if (!MANAGED_ROLES.includes(role)) {
      return res.status(403).json({
        success: false,
        message: 'Akun baru hanya dapat dibuat untuk role Admin atau Tim Dapur.',
      });
    }

    const existing = await prisma.user.findUnique({
      where: { email: normalizedEmail },
      select: { id: true },
    });

    if (existing) {
      return res.status(409).json({
        success: false,
        message: `Email "${normalizedEmail}" sudah terdaftar. Gunakan email lain.`,
      });
    }

    const hashedPassword = await bcrypt.hash(String(password), 10);

    const created = await prisma.user.create({
      data: {
        name: trimmedName,
        email: normalizedEmail,
        password: hashedPassword,
        role,
      },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        createdAt: true,
        updatedAt: true,
      },
    });

    return res.status(201).json({
      success: true,
      message: `Akun "${created.name}" (${role === 'admin' ? 'Admin' : 'Tim Dapur'}) berhasil dibuat.`,
      data: { ...created, isActive: true },
    });
  } catch (error) {
    console.error('Error createUser:', error);
    return res.status(500).json({
      success: false,
      message: 'Gagal membuat akun baru.',
      error: error.message,
    });
  }
}

/**
 * Perbarui data akun Admin atau Tim Dapur (Owner only)
 */
export async function updateUser(req, res) {
  try {
    const id = parseInt(req.params.id, 10);
    if (isNaN(id)) {
      return res.status(400).json({ success: false, message: 'ID akun tidak valid.' });
    }

    const existing = await prisma.user.findUnique({
      where: { id },
      select: { id: true, role: true },
    });
    if (!existing) {
      return res.status(404).json({ success: false, message: 'Akun tidak ditemukan.' });
    }

    if (existing.role === 'owner') {
      return res.status(403).json({
        success: false,
        message: 'Akun Owner tidak dapat diubah melalui Manajemen Akun.',
      });
    }

    const { name, email, password, role } = req.body;
    const trimmedName = String(name || '').trim();
    const normalizedEmail = String(email || '').trim().toLowerCase();

    if (!MANAGED_ROLES.includes(role)) {
      return res.status(403).json({
        success: false,
        message: 'Role akun hanya dapat berupa Admin atau Tim Dapur.',
      });
    }

    const duplicate = await prisma.user.findFirst({
      where: {
        email: normalizedEmail,
        id: { not: id },
      },
      select: { id: true },
    });

    if (duplicate) {
      return res.status(409).json({
        success: false,
        message: `Email "${normalizedEmail}" sudah digunakan oleh akun lain.`,
      });
    }

    const updateData = {
      name: trimmedName,
      email: normalizedEmail,
      role,
    };

    if (password && String(password).trim().length > 0) {
      updateData.password = await bcrypt.hash(String(password), 10);
    }

    await prisma.user.update({
      where: { id },
      data: updateData,
      select: { id: true },
    });

    const rows = await prisma.$queryRaw`
      SELECT id, name, email, role, is_active AS isActive, created_at AS createdAt, updated_at AS updatedAt
      FROM users
      WHERE id = ${id}
      LIMIT 1
    `;
    const updated = formatUserRow(rows[0]);

    return res.json({
      success: true,
      message: `Data akun "${updated.name}" berhasil diperbarui.`,
      data: updated,
    });
  } catch (error) {
    console.error('Error updateUser:', error);
    return res.status(500).json({
      success: false,
      message: 'Gagal memperbarui data akun.',
      error: error.message,
    });
  }
}

/**
 * Aktifkan atau nonaktifkan akun Admin / Tim Dapur (Owner only)
 */
export async function toggleUserStatus(req, res) {
  try {
    const id = parseInt(req.params.id, 10);
    if (isNaN(id)) {
      return res.status(400).json({ success: false, message: 'ID akun tidak valid.' });
    }

    const rows = await prisma.$queryRaw`
      SELECT id, name, email, role, is_active AS isActive
      FROM users
      WHERE id = ${id}
      LIMIT 1
    `;
    const existing = rows[0];
    if (!existing) {
      return res.status(404).json({ success: false, message: 'Akun tidak ditemukan.' });
    }

    if (existing.role === 'owner') {
      return res.status(403).json({
        success: false,
        message: 'Status akun Owner tidak dapat dinonaktifkan.',
      });
    }

    const currentActive = Boolean(existing.isActive);
    const nextActive =
      typeof req.body?.isActive === 'boolean' ? req.body.isActive : !currentActive;

    await prisma.$executeRaw`
      UPDATE users
      SET is_active = ${nextActive ? 1 : 0}, updated_at = NOW(3)
      WHERE id = ${id}
    `;

    const updatedRows = await prisma.$queryRaw`
      SELECT id, name, email, role, is_active AS isActive, created_at AS createdAt, updated_at AS updatedAt
      FROM users
      WHERE id = ${id}
      LIMIT 1
    `;
    const updated = formatUserRow(updatedRows[0]);

    return res.json({
      success: true,
      message: nextActive
        ? `Akun "${updated.name}" berhasil diaktifkan.`
        : `Akun "${updated.name}" berhasil dinonaktifkan.`,
      data: updated,
    });
  } catch (error) {
    console.error('Error toggleUserStatus:', error);
    return res.status(500).json({
      success: false,
      message: 'Gagal mengubah status akun.',
      error: error.message,
    });
  }
}
