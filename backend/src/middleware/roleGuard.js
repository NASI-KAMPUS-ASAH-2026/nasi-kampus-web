/**
 * Middleware otorisasi berbasis role
 * Membatasi akses endpoint berdasarkan role user
 */

/**
 * Membuat middleware yang hanya mengizinkan role tertentu
 * @param  {...string} roles - Daftar role yang diizinkan (misal: 'ADMIN', 'OWNER')
 * @returns {import('express').RequestHandler}
 */
export function authorize(...roles) {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: 'Anda tidak memiliki akses ke resource ini.',
      });
    }

    next();
  };
}
