/**
 * Validasi request menggunakan express-validator
 * Kumpulan aturan validasi untuk berbagai endpoint
 */
import { body, validationResult } from 'express-validator';

/**
 * Validasi untuk pembuatan order
 */
export const validateOrder = [
  body('customerName')
    .notEmpty()
    .withMessage('Nama pelanggan wajib diisi.')
    .trim(),
  body('customerPhone')
    .notEmpty()
    .withMessage('Nomor telepon wajib diisi.')
    .matches(/^(\+62|62|0)8[1-9][0-9]{6,10}$/)
    .withMessage('Format nomor telepon Indonesia tidak valid.'),
  body('orderDate')
    .isDate()
    .withMessage('Tanggal order harus berupa format tanggal yang valid.'),
  body('items')
    .isArray({ min: 1 })
    .withMessage('Order harus memiliki minimal 1 item.'),
];

/**
 * Validasi untuk login
 */
export const validateLogin = [
  body('email')
    .trim()
    .notEmpty()
    .withMessage('Email wajib diisi.')
    .isEmail()
    .withMessage('Format email tidak valid.'),
  body('password')
    .notEmpty()
    .withMessage('Password wajib diisi.')
    .isLength({ min: 4 })
    .withMessage('Password minimal 4 karakter.'),
  body('role')
    .notEmpty()
    .withMessage('Role wajib dipilih.')
    .isIn(['admin', 'owner', 'kitchen'])
    .withMessage('Role tidak valid. Pilih Admin, Owner, atau Tim Dapur.'),
];

/**
 * Validasi untuk pembuatan/update bahan baku
 */
export const validateIngredient = [
  body('name')
    .notEmpty()
    .withMessage('Nama bahan baku wajib diisi.')
    .trim(),
  body('category')
    .notEmpty()
    .withMessage('Kategori wajib diisi.'),
  body('unit')
    .notEmpty()
    .withMessage('Satuan wajib diisi.'),
];

/**
 * Validasi untuk pembuatan pembelian bahan baku
 */
export const validatePurchase = [
  body('purchaseDate')
    .isDate()
    .withMessage('Tanggal pembelian harus berupa format tanggal yang valid.'),
  body('supplier')
    .notEmpty()
    .withMessage('Nama toko wajib diisi.')
    .trim(),
  body('items')
    .isArray({ min: 1 })
    .withMessage('Pembelian harus memiliki minimal 1 item.'),
];

/**
 * Validasi pembuatan akun Admin / Tim Dapur oleh Owner
 */
export const validateCreateUser = [
  body('name')
    .trim()
    .notEmpty()
    .withMessage('Nama lengkap wajib diisi.'),
  body('email')
    .trim()
    .notEmpty()
    .withMessage('Email wajib diisi.')
    .isEmail()
    .withMessage('Format email tidak valid.'),
  body('password')
    .notEmpty()
    .withMessage('Password wajib diisi.')
    .isLength({ min: 4 })
    .withMessage('Password minimal 4 karakter.'),
  body('role')
    .notEmpty()
    .withMessage('Role akun wajib dipilih.')
    .isIn(['admin', 'kitchen'])
    .withMessage('Role hanya dapat diisi Admin atau Tim Dapur.'),
];

/**
 * Validasi pembaruan akun Admin / Tim Dapur oleh Owner
 */
export const validateUpdateUser = [
  body('name')
    .trim()
    .notEmpty()
    .withMessage('Nama lengkap wajib diisi.'),
  body('email')
    .trim()
    .notEmpty()
    .withMessage('Email wajib diisi.')
    .isEmail()
    .withMessage('Format email tidak valid.'),
  body('password')
    .optional({ values: 'falsy' })
    .isLength({ min: 4 })
    .withMessage('Password minimal 4 karakter.'),
  body('role')
    .notEmpty()
    .withMessage('Role akun wajib dipilih.')
    .isIn(['admin', 'kitchen'])
    .withMessage('Role hanya dapat diisi Admin atau Tim Dapur.'),
];

/**
 * Middleware untuk menangani hasil validasi
 * Mengembalikan 400 beserta daftar error jika validasi gagal
 * @param {import('express').Request} req
 * @param {import('express').Response} res
 * @param {import('express').NextFunction} next
 */
export function handleValidation(req, res, next) {
  const errors = validationResult(req);

  if (!errors.isEmpty()) {
    return res.status(400).json({
      success: false,
      errors: errors.array().map((err) => ({
        field: err.path,
        message: err.msg,
      })),
    });
  }

  next();
}
