/**
 * Utilitas pembuatan kode unik untuk Order, Purchase, dan Ingredient
 */
import crypto from 'crypto';

/**
 * Generate kode order dengan format NK-YYYYMM-XXXX
 * @returns {string} Kode order unik
 * @example "NK-202611-A3F1"
 */
export function generateOrderCode() {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const hex = crypto.randomBytes(2).toString('hex').toUpperCase();

  return `NK-${year}${month}-${hex}`;
}

/**
 * Generate kode pembelian bahan baku dengan format PB-YYYYMM-XXX
 * @param {string} yearMonth - Format YYYYMM (misal: "202611")
 * @param {number} counter - Nomor urut pembelian
 * @returns {string} Kode pembelian
 * @example "PB-202611-001"
 */
export function generatePurchaseCode(yearMonth, counter) {
  const paddedCounter = String(counter).padStart(3, '0');
  return `PB-${yearMonth}-${paddedCounter}`;
}

/**
 * Generate kode bahan baku dengan format ING-XXX
 * @param {number} counter - Nomor urut bahan baku
 * @returns {string} Kode bahan baku
 * @example "ING-001"
 */
export function generateIngredientCode(counter) {
  const paddedCounter = String(counter).padStart(3, '0');
  return `ING-${paddedCounter}`;
}
