-- phpMyAdmin SQL Dump
-- version 5.2.2
-- https://www.phpmyadmin.net/
--
-- Host: localhost:3306
-- Generation Time: Dec 07, 2026 at 11:21 AM
-- Server version: 8.0.30
-- PHP Version: 8.1.10

SET SQL_MODE = "NO_AUTO_VALUE_ON_ZERO";
START TRANSACTION;
SET time_zone = "+00:00";


/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET @OLD_CHARACTER_SET_RESULTS=@@CHARACTER_SET_RESULTS */;
/*!40101 SET @OLD_COLLATION_CONNECTION=@@COLLATION_CONNECTION */;
/*!40101 SET NAMES utf8mb4 */;

--
-- Database: `nasi_kampus_db`
--

-- --------------------------------------------------------

--
-- Table structure for table `ingredients`
--

CREATE TABLE `ingredients` (
  `id` int NOT NULL,
  `code` varchar(20) COLLATE utf8mb4_unicode_ci NOT NULL,
  `name` varchar(100) COLLATE utf8mb4_unicode_ci NOT NULL,
  `category` varchar(50) COLLATE utf8mb4_unicode_ci NOT NULL,
  `unit` varchar(20) COLLATE utf8mb4_unicode_ci NOT NULL,
  `current_stock` double NOT NULL DEFAULT '0',
  `min_stock` double NOT NULL DEFAULT '0',
  `created_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updated_at` datetime(3) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `ingredients`
--

INSERT INTO `ingredients` (`id`, `code`, `name`, `category`, `unit`, `current_stock`, `min_stock`, `created_at`, `updated_at`) VALUES
(1, 'ING-001', 'Ayam Broiler', 'Protein', 'kg', 25, 10, '2026-11-25 13:22:29.154', '2026-11-25 13:22:29.154'),
(2, 'ING-002', 'Bebek Peking', 'Protein', 'kg', 8, 5, '2026-11-25 13:22:29.171', '2026-11-25 13:22:29.171'),
(3, 'ING-003', 'Tempe', 'Protein', 'papan', 15, 8, '2026-11-25 13:22:29.180', '2026-11-25 13:22:29.180'),
(4, 'ING-004', 'Beras Premium', 'Bahan Pokok', 'kg', 50, 20, '2026-11-25 13:22:29.187', '2026-11-25 13:22:29.187'),
(5, 'ING-005', 'Minyak Goreng', 'Bahan Pokok', 'liter', 20, 10, '2026-11-25 13:22:29.195', '2026-11-25 13:22:29.195'),
(6, 'ING-006', 'Cabai Rawit', 'Bumbu & Rempah', 'kg', 3, 2, '2026-11-25 13:22:29.204', '2026-11-25 13:22:29.204'),
(7, 'ING-007', 'Cabai Merah Besar', 'Bumbu & Rempah', 'kg', 4, 2, '2026-11-25 13:22:29.211', '2026-11-25 13:22:29.211'),
(8, 'ING-008', 'Bawang Merah', 'Bumbu & Rempah', 'kg', 5, 3, '2026-11-25 13:22:29.218', '2026-11-25 13:22:29.218'),
(9, 'ING-009', 'Bawang Putih', 'Bumbu & Rempah', 'kg', 4, 2, '2026-11-25 13:22:29.226', '2026-11-25 13:22:29.226'),
(10, 'ING-010', 'Lalapan (Timun, Kubis, Kemangi)', 'Sayuran', 'paket', 20, 10, '2026-11-25 13:22:29.233', '2026-11-25 13:22:29.233'),
(11, 'ING-011', 'Kotak Nasi Standar', 'Kemasan & Pelengkap', 'pcs', 200, 100, '2026-11-25 13:22:29.244', '2026-11-25 13:22:29.244'),
(12, 'ING-012', 'Styrofoam', 'Kemasan & Pelengkap', 'pcs', 150, 50, '2026-11-25 13:22:29.259', '2026-11-25 13:22:29.259'),
(13, 'ING-013', 'Air Mineral Gelas (AMDK)', 'Minuman & Snack', 'karton', 10, 5, '2026-11-25 13:22:29.267', '2026-11-25 13:22:29.267'),
(14, 'ING-014', 'Teh Kotak (STee)', 'Minuman & Snack', 'karton', 8, 4, '2026-11-25 13:22:29.274', '2026-11-25 13:22:29.274'),
(15, 'ING-015', 'Serondeng', 'Bumbu & Rempah', 'kg', 2, 1, '2026-11-25 13:22:29.284', '2026-11-25 13:22:29.284'),
(16, 'ING-016', 'ikan dori', 'Bahan Pokok', 'kg', 10, 10, '2026-12-07 06:55:32.849', '2026-12-07 06:55:32.849');

-- --------------------------------------------------------

--
-- Table structure for table `orders`
--

CREATE TABLE `orders` (
  `id` int NOT NULL,
  `order_code` varchar(20) COLLATE utf8mb4_unicode_ci NOT NULL,
  `customer_name` varchar(100) COLLATE utf8mb4_unicode_ci NOT NULL,
  `customer_phone` varchar(20) COLLATE utf8mb4_unicode_ci NOT NULL,
  `order_date` date NOT NULL,
  `status` varchar(50) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'Menunggu Konfirmasi & DP',
  `total` int NOT NULL DEFAULT '0',
  `dp_amount` int DEFAULT NULL,
  `dp_notes` text COLLATE utf8mb4_unicode_ci,
  `notes` text COLLATE utf8mb4_unicode_ci,
  `pickup` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `created_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updated_at` datetime(3) NOT NULL,
  `is_active` tinyint(1) NOT NULL DEFAULT '1'
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `orders`
--

INSERT INTO `orders` (`id`, `order_code`, `customer_name`, `customer_phone`, `order_date`, `status`, `total`, `dp_amount`, `dp_notes`, `notes`, `pickup`, `created_at`, `updated_at`, `is_active`) VALUES
(1, 'NK-202611-00AE', 'Budi Santoso', '081234567890', '2026-12-01', 'Menunggu Jemputan', 250000, 100000, 'Pesanan selesai disiapkan dan siap dijemput di outlet Nasi Kampus.', 'Pesanan catering acara seminar', 'Ambil Sendiri di Dapur / Outlet Nasi Kampus Samarinda', '2026-11-25 13:27:38.203', '2026-11-25 13:42:50.775', 1),
(2, 'NK-202611-99F3', 'paros ganteng', '+62895705081807', '2026-11-28', 'DP Diterima & Masuk Antrean', 200000, 100000, NULL, '', 'Ambil Sendiri di Dapur / Outlet Nasi Kampus Samarinda', '2026-11-25 13:41:08.578', '2026-12-07 11:19:40.289', 0),
(3, 'NK-202611-61A1', 'Revisi Test Customer', '081999888777', '2026-12-05', 'Menunggu Jemputan', 180000, 100000, 'DP Rp 100.000 via Transfer Bank', 'Uji alur revisi', 'Ambil Sendiri di Dapur / Outlet Nasi Kampus Samarinda', '2026-11-25 14:11:31.031', '2026-11-25 14:11:31.329', 1),
(4, 'NK-202611-9041', 'paros ganteng pesen lagi', '+62895705081807', '2026-11-28', 'DP Diterima & Masuk Antrean', 400000, 150000, 'DP Rp 150.000 via Transfer Bank', '', 'Ambil Sendiri di Dapur / Outlet Nasi Kampus Samarinda', '2026-11-25 14:13:06.692', '2026-12-07 11:19:34.695', 0),
(5, 'NK-202611-07AF', 'anjay paros pesen lagi', '+62895705081807', '2026-12-10', 'Menunggu Jemputan', 300000, 150000, 'Pesanan selesai disiapkan dan siap dijemput di outlet Nasi Kampus.', '', 'Ambil Sendiri di Dapur / Outlet Nasi Kampus Samarinda', '2026-11-25 14:30:12.998', '2026-12-07 11:19:25.833', 0),
(6, 'NK-202611-0883', 'pesen lagi nih paros', '+62895705081807', '2026-11-26', 'Dikonfirmasi', 100000, NULL, 'Pesanan telah diterima & dikonfirmasi oleh Admin. Menunggu input DP di menu Pembayaran.', '', 'Ambil Sendiri di Dapur / Outlet Nasi Kampus Samarinda', '2026-11-25 15:00:20.128', '2026-12-07 11:19:30.612', 0),
(7, 'NK-202611-E6C6', 'faros', '+62895705081807', '2026-11-28', 'Menunggu Konfirmasi & DP', 150000, NULL, NULL, '', 'Ambil Sendiri di Dapur / Outlet Nasi Kampus Samarinda', '2026-11-27 08:52:45.816', '2026-11-27 08:52:45.816', 1),
(8, 'NK-202612-2D3E', 'Paros nih', '+62812456789', '2026-12-09', 'Menunggu Jemputan', 154000, 77000, 'Pesanan selesai disiapkan dan siap dijemput di outlet Nasi Kampus.', 'mau banyak', 'Ambil Sendiri di Dapur / Outlet Nasi Kampus Samarinda', '2026-12-07 06:38:08.713', '2026-12-07 06:44:42.965', 1),
(9, 'NK-202612-96AA', 'faros', '+62812456789', '2026-12-09', 'Menunggu Konfirmasi & DP', 70000, NULL, NULL, 'Dibutuhkan jam 13.00', 'Ambil Sendiri di Dapur / Outlet Nasi Kampus Samarinda', '2026-12-07 11:06:43.955', '2026-12-07 11:06:43.955', 1);

-- --------------------------------------------------------

--
-- Table structure for table `order_history`
--

CREATE TABLE `order_history` (
  `id` int NOT NULL,
  `order_id` int NOT NULL,
  `status` varchar(50) COLLATE utf8mb4_unicode_ci NOT NULL,
  `note` text COLLATE utf8mb4_unicode_ci,
  `created_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `order_history`
--

INSERT INTO `order_history` (`id`, `order_id`, `status`, `note`, `created_at`) VALUES
(1, 1, 'Menunggu Konfirmasi & DP', 'Pesanan dibuat di website. Menunggu konfirmasi ketersediaan & pembayaran DP melalui WhatsApp.', '2026-11-25 13:27:38.203'),
(2, 1, 'DP Diterima & Masuk Antrean', 'DP 100rb ditransfer via BCA', '2026-11-25 13:27:38.320'),
(3, 2, 'Menunggu Konfirmasi & DP', 'Pesanan dibuat di website. Menunggu konfirmasi ketersediaan & pembayaran DP melalui WhatsApp.', '2026-11-25 13:41:08.578'),
(4, 1, 'Sedang Dipersiapkan', 'Pesanan mulai diproses dan dimasak oleh Tim Dapur.', '2026-11-25 13:42:49.707'),
(5, 1, 'Menunggu Jemputan', 'Pesanan selesai disiapkan dan siap dijemput di outlet Nasi Kampus.', '2026-11-25 13:42:50.770'),
(6, 2, 'DP Diterima & Masuk Antrean', 'Status diperbarui menjadi \"DP Diterima & Masuk Antrean\" oleh Bapak Bayu (Owner) (owner).', '2026-11-25 13:47:10.199'),
(7, 3, 'Menunggu Konfirmasi & DP', 'Pesanan dibuat di website. Menunggu konfirmasi ketersediaan & pembayaran DP melalui WhatsApp.', '2026-11-25 14:11:31.031'),
(8, 3, 'Dikonfirmasi', 'Dikonfirmasi Admin', '2026-11-25 14:11:31.163'),
(9, 3, 'DP Diterima & Masuk Antrean', 'DP Rp 100.000 via Transfer Bank', '2026-11-25 14:11:31.259'),
(10, 3, 'Sedang Dipersiapkan', 'Status diperbarui menjadi \"Sedang Dipersiapkan\" oleh Tim Dapur (kitchen).', '2026-11-25 14:11:31.303'),
(11, 3, 'Menunggu Jemputan', 'Status diperbarui menjadi \"Menunggu Jemputan\" oleh Tim Dapur (kitchen).', '2026-11-25 14:11:31.326'),
(12, 4, 'Menunggu Konfirmasi & DP', 'Pesanan dibuat di website. Menunggu konfirmasi ketersediaan & pembayaran DP melalui WhatsApp.', '2026-11-25 14:13:06.692'),
(13, 4, 'Dikonfirmasi', 'Pesanan telah diterima & dikonfirmasi oleh Admin. Menunggu input DP di menu Pembayaran.', '2026-11-25 14:15:10.651'),
(14, 4, 'DP Diterima & Masuk Antrean', 'DP Rp 150.000 via Transfer Bank', '2026-11-25 14:28:16.828'),
(15, 5, 'Menunggu Konfirmasi & DP', 'Pesanan dibuat di website. Menunggu konfirmasi ketersediaan & pembayaran DP melalui WhatsApp.', '2026-11-25 14:30:12.998'),
(16, 5, 'Dikonfirmasi', 'Pesanan telah diterima & dikonfirmasi oleh Admin. Menunggu input DP di menu Pembayaran.', '2026-11-25 14:30:48.740'),
(17, 5, 'DP Diterima & Masuk Antrean', 'Pembayaran DP sebesar Rp 150.000 (QRIS) dicatat oleh Admin. Pesanan diteruskan ke Tim Dapur.', '2026-11-25 14:31:00.095'),
(18, 5, 'Sedang Dipersiapkan', 'Pesanan mulai diproses dan dimasak oleh Tim Dapur.', '2026-11-25 14:31:53.032'),
(19, 5, 'Menunggu Jemputan', 'Pesanan selesai disiapkan dan siap dijemput di outlet Nasi Kampus.', '2026-11-25 14:31:59.031'),
(20, 6, 'Menunggu Konfirmasi & DP', 'Pesanan dibuat di website. Menunggu konfirmasi ketersediaan & pembayaran DP melalui WhatsApp.', '2026-11-25 15:00:20.128'),
(21, 6, 'Dikonfirmasi', 'Pesanan telah diterima & dikonfirmasi oleh Admin. Menunggu input DP di menu Pembayaran.', '2026-11-25 15:00:57.027'),
(22, 7, 'Menunggu Konfirmasi & DP', 'Pesanan dibuat di website. Menunggu konfirmasi ketersediaan & pembayaran DP melalui WhatsApp.', '2026-11-27 08:52:45.816'),
(23, 8, 'Menunggu Konfirmasi & DP', 'Pesanan dibuat di website. Menunggu konfirmasi ketersediaan & pembayaran DP melalui WhatsApp.', '2026-12-07 06:38:08.713'),
(24, 8, 'Dikonfirmasi', 'Pesanan telah diterima & dikonfirmasi oleh Admin. Menunggu input DP di menu Pembayaran.', '2026-12-07 06:41:47.742'),
(25, 8, 'DP Diterima & Masuk Antrean', 'Pembayaran DP (DP 50%) sebesar Rp 77.000 (QRIS) dicatat oleh Admin. Pesanan diteruskan ke Tim Dapur.', '2026-12-07 06:43:18.327'),
(26, 8, 'Sedang Dipersiapkan', 'Pesanan mulai diproses dan dimasak oleh Tim Dapur.', '2026-12-07 06:44:37.656'),
(27, 8, 'Menunggu Jemputan', 'Pesanan selesai disiapkan dan siap dijemput di outlet Nasi Kampus.', '2026-12-07 06:44:42.962'),
(28, 9, 'Menunggu Konfirmasi & DP', 'Pesanan dibuat di website. Menunggu konfirmasi ketersediaan & pembayaran DP melalui WhatsApp.', '2026-12-07 11:06:43.955'),
(29, 5, 'Menunggu Jemputan', 'Pesanan dinonaktifkan (dihapus dari tampilan website) oleh Admin Nasi Kampus.', '2026-12-07 11:19:25.817'),
(30, 6, 'Dikonfirmasi', 'Pesanan dinonaktifkan (dihapus dari tampilan website) oleh Admin Nasi Kampus.', '2026-12-07 11:19:30.607'),
(31, 4, 'DP Diterima & Masuk Antrean', 'Pesanan dinonaktifkan (dihapus dari tampilan website) oleh Admin Nasi Kampus.', '2026-12-07 11:19:34.691'),
(32, 2, 'DP Diterima & Masuk Antrean', 'Pesanan dinonaktifkan (dihapus dari tampilan website) oleh Admin Nasi Kampus.', '2026-12-07 11:19:40.286');

-- --------------------------------------------------------

--
-- Table structure for table `order_items`
--

CREATE TABLE `order_items` (
  `id` int NOT NULL,
  `order_id` int NOT NULL,
  `product_id` int NOT NULL,
  `product_name` varchar(100) COLLATE utf8mb4_unicode_ci NOT NULL,
  `category` varchar(20) COLLATE utf8mb4_unicode_ci NOT NULL,
  `unit_price` int NOT NULL,
  `qty` int NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `order_items`
--

INSERT INTO `order_items` (`id`, `order_id`, `product_id`, `product_name`, `category`, `unit_price`, `qty`) VALUES
(1, 1, 2, 'Paket 2', 'nasi-box', 15000, 10),
(2, 1, 11, 'Snack Box 3', 'snack-box', 10000, 10),
(3, 2, 5, 'Paket 4', 'nasi-box', 20000, 10),
(4, 3, 1, 'Paket 1', 'nasi-box', 12000, 15),
(5, 4, 5, 'Paket 4', 'nasi-box', 20000, 20),
(6, 5, 5, 'Paket 4', 'nasi-box', 20000, 15),
(7, 6, 5, 'Paket 4', 'nasi-box', 20000, 5),
(8, 7, 2, 'Paket 2', 'nasi-box', 15000, 10),
(9, 8, 11, 'Snack Box 3', 'snack-box', 10000, 11),
(10, 8, 2, 'Paket 2', 'nasi-box', 15000, 1),
(11, 8, 3, 'Paket 2 Ayam Bumbu', 'nasi-box', 17000, 1),
(12, 8, 1, 'Paket 1', 'nasi-box', 12000, 1),
(13, 9, 10, 'Snack Box 2', 'snack-box', 7000, 10);

-- --------------------------------------------------------

--
-- Table structure for table `products`
--

CREATE TABLE `products` (
  `id` int NOT NULL,
  `slug` varchar(50) COLLATE utf8mb4_unicode_ci NOT NULL,
  `name` varchar(100) COLLATE utf8mb4_unicode_ci NOT NULL,
  `category` varchar(20) COLLATE utf8mb4_unicode_ci NOT NULL,
  `price` int NOT NULL,
  `packaging` varchar(50) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `best_seller` tinyint(1) NOT NULL DEFAULT '0',
  `featured` tinyint(1) NOT NULL DEFAULT '0',
  `available` tinyint(1) NOT NULL DEFAULT '1',
  `items` json DEFAULT NULL,
  `description` text COLLATE utf8mb4_unicode_ci,
  `image` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `alt` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `created_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updated_at` datetime(3) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `products`
--

INSERT INTO `products` (`id`, `slug`, `name`, `category`, `price`, `packaging`, `best_seller`, `featured`, `available`, `items`, `description`, `image`, `alt`, `created_at`, `updated_at`) VALUES
(1, 'paket-1', 'Paket 1', 'nasi-box', 12000, 'Styrofoam', 0, 0, 1, '[\"Nasi\", \"Ayam Krispi\", \"Lalapan\", \"Sambel Sachet\"]', 'Nasi, Ayam Krispi, Lalapan, dan Sambel Sachet. Kemasan: Styrofoam.', NULL, NULL, '2026-11-25 13:22:28.842', '2026-11-25 13:22:28.842'),
(2, 'paket-2', 'Paket 2', 'nasi-box', 15000, 'Kotak Standar', 1, 1, 1, '[\"Nasi\", \"Ayam Krispi\", \"Lalapan\", \"Tempe\", \"Sambel\", \"AMDK\", \"Sendok\"]', 'Nasi, Ayam Krispi, Lalapan, Tempe, Sambel, AMDK (Air Minum Dalam Kemasan), dan Sendok.', NULL, NULL, '2026-11-25 13:22:29.030', '2026-11-25 13:22:29.030'),
(3, 'paket-2-ayam-bumbu', 'Paket 2 Ayam Bumbu', 'nasi-box', 17000, 'Kotak Standar', 0, 0, 1, '[\"Nasi\", \"Ayam Bumbu\", \"Lalapan\", \"Tempe\", \"Sambel\", \"AMDK\", \"Sendok\"]', 'Nasi, Ayam Bumbu, Lalapan, Tempe, Sambel, AMDK (Air Minum Dalam Kemasan), dan Sendok.', NULL, NULL, '2026-11-25 13:22:29.043', '2026-11-25 13:22:29.043'),
(4, 'paket-3', 'Paket 3', 'nasi-box', 17000, 'Kotak Standar', 0, 0, 1, '[\"Nasi\", \"Ayam Serondeng\", \"Lalapan\", \"Tempe\", \"Sambel Ijo\", \"Sendok\"]', 'Nasi, Ayam Serondeng, Lalapan, Tempe, Sambel Ijo, dan Sendok.', NULL, NULL, '2026-11-25 13:22:29.058', '2026-11-25 13:22:29.058'),
(5, 'paket-4', 'Paket 4', 'nasi-box', 20000, 'Kotak Lengkap', 1, 1, 1, '[\"Nasi\", \"Ayam Serondeng/Bumbu\", \"Lalapan\", \"Tempe\", \"Sambel Ijo\", \"AMDK\", \"Buah\", \"Kerupuk\", \"Sendok\"]', 'Nasi, Ayam Serondeng/Bumbu, Lalapan, Tempe, Sambel Ijo, AMDK, Buah, Kerupuk, dan Sendok.', NULL, NULL, '2026-11-25 13:22:29.067', '2026-11-25 13:22:29.067'),
(6, 'paket-5', 'Paket 5', 'nasi-box', 25000, 'Kotak Motif', 0, 1, 1, '[\"Nasi\", \"Ayam Juragan / Ikan Nila\", \"Lalapan\", \"Sambel Ijo\", \"Tempe\", \"Sendok\"]', 'Nasi, pilihan Ayam Juragan atau Ikan Nila, Lalapan, Sambel Ijo, Tempe, dan Sendok. Kemasan: Kotak Motif.', NULL, NULL, '2026-11-25 13:22:29.079', '2026-11-25 13:22:29.079'),
(7, 'paket-spesial', 'Paket Spesial', 'nasi-box', 30000, 'Kotak Spesial', 0, 1, 1, '[\"Nasi\", \"Ayam Juragan\", \"Lalapan\", \"Tempe\", \"Sambel Ijo\", \"Buah\", \"Kerupuk\", \"Sendok\", \"AMDK\"]', 'Nasi, Ayam Juragan, Lalapan, Tempe, Sambel Ijo, Buah, Kerupuk, Sendok, dan AMDK.', NULL, NULL, '2026-11-25 13:22:29.089', '2026-11-25 13:22:29.089'),
(8, 'paket-bebek', 'Paket Bebek', 'nasi-box', 33000, 'Kotak Motif', 0, 1, 1, '[\"Nasi\", \"Bebek Juragan\", \"Lalapan\", \"Tempe\", \"Sambel Ijo\", \"Sendok\"]', 'Nasi, Bebek Juragan, Lalapan, Tempe, Sambel Ijo, dan Sendok. Kemasan: Kotak Motif.', NULL, NULL, '2026-11-25 13:22:29.099', '2026-11-25 13:22:29.099'),
(9, 'snack-box-1', 'Snack Box 1', 'snack-box', 5000, 'Kotak Snack', 0, 0, 1, '[\"Air Mineral Gelas (AMDK)\", \"2 Kue\", \"Permen\"]', 'Berisi air mineral gelas (AMDK), 2 kue, dan permen.', NULL, NULL, '2026-11-25 13:22:29.107', '2026-11-25 13:22:29.107'),
(10, 'snack-box-2', 'Snack Box 2', 'snack-box', 7000, 'Kotak Snack', 0, 0, 1, '[\"Air Mineral Gelas (AMDK)\", \"3 Kue\", \"Permen\"]', 'Berisi air mineral gelas (AMDK), 3 kue, dan permen.', NULL, NULL, '2026-11-25 13:22:29.114', '2026-11-25 13:22:29.114'),
(11, 'snack-box-3', 'Snack Box 3', 'snack-box', 10000, 'Kotak Warna', 0, 1, 1, '[\"Air Mineral Gelas (AMDK)\", \"4 Kue\", \"Permen\", \"Kotak Warna\"]', 'Berisi air mineral gelas (AMDK), 4 kue, permen, dan kotak warna.', NULL, NULL, '2026-11-25 13:22:29.121', '2026-11-25 13:22:29.121'),
(12, 'snack-box-4', 'Snack Box 4', 'snack-box', 12000, 'Kotak Warna', 0, 0, 1, '[\"Teh Kotak (STee)\", \"4 Kue\", \"Permen\", \"Kotak Warna\"]', 'Berisi teh kotak (STee), 4 kue, permen, dan kotak warna.', NULL, NULL, '2026-11-25 13:22:29.129', '2026-11-25 13:22:29.129'),
(13, 'snack-box-5', 'Snack Box 5', 'snack-box', 15000, 'Kotak Warna', 0, 1, 1, '[\"Teh Kotak (STee)\", \"5 Kue\", \"Permen\", \"Kotak Warna\"]', 'Berisi teh kotak (STee), 5 kue, permen, dan kotak warna.', NULL, NULL, '2026-11-25 13:22:29.136', '2026-11-25 13:22:29.136'),
(14, 'snack-premium', 'Snack Premium', 'snack-box', 25000, 'Kotak Warna', 0, 1, 1, '[\"Teh Kotak\", \"3 Kue Premium\", \"Permen\", \"Kotak Warna\"]', 'Berisi Teh Kotak, 3 kue premium, permen, dan kotak warna.', NULL, NULL, '2026-11-25 13:22:29.146', '2026-11-25 13:22:29.146');

-- --------------------------------------------------------

--
-- Table structure for table `purchases`
--

CREATE TABLE `purchases` (
  `id` int NOT NULL,
  `purchase_code` varchar(20) COLLATE utf8mb4_unicode_ci NOT NULL,
  `purchase_date` date NOT NULL,
  `supplier` varchar(100) COLLATE utf8mb4_unicode_ci NOT NULL,
  `total` int NOT NULL DEFAULT '0',
  `notes` text COLLATE utf8mb4_unicode_ci,
  `created_by_id` int NOT NULL,
  `created_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updated_at` datetime(3) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Table structure for table `purchase_items`
--

CREATE TABLE `purchase_items` (
  `id` int NOT NULL,
  `purchase_id` int NOT NULL,
  `ingredient_id` int NOT NULL,
  `qty` double NOT NULL,
  `unit_price` int NOT NULL,
  `subtotal` int NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Table structure for table `users`
--

CREATE TABLE `users` (
  `id` int NOT NULL,
  `name` varchar(100) COLLATE utf8mb4_unicode_ci NOT NULL,
  `email` varchar(100) COLLATE utf8mb4_unicode_ci NOT NULL,
  `password` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `role` enum('admin','owner','kitchen') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'kitchen',
  `created_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updated_at` datetime(3) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `users`
--

INSERT INTO `users` (`id`, `name`, `email`, `password`, `role`, `created_at`, `updated_at`) VALUES
(1, 'Admin Nasi Kampus', 'admin@nasikampus.com', '$2a$10$qhZz/i3zIqVRjmTRM.svX.bv1djMg68Q/3lcRSHSkHguMl7YFJv6G', 'admin', '2026-11-25 13:22:28.376', '2026-11-25 13:22:28.376'),
(2, 'Bapak Bayu (Owner)', 'owner@nasikampus.com', '$2a$10$62zowyygl9q8rzgbzYFla.k8r0YzlhNWPxgGa8gFw64nwyx6IHY7C', 'owner', '2026-11-25 13:22:28.668', '2026-11-25 13:22:28.668'),
(3, 'Tim Dapur', 'dapur@nasikampus.com', '$2a$10$gI3vfB.mW6DIWT6RXaYQuuJps3JLieOXLpdWPfZyGzTpJqmG7AR/q', 'kitchen', '2026-11-25 13:22:28.828', '2026-11-25 13:22:28.828');

--
-- Indexes for dumped tables
--

--
-- Indexes for table `ingredients`
--
ALTER TABLE `ingredients`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `ingredients_code_key` (`code`);

--
-- Indexes for table `orders`
--
ALTER TABLE `orders`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `orders_order_code_key` (`order_code`),
  ADD KEY `orders_status_idx` (`status`),
  ADD KEY `orders_order_date_idx` (`order_date`),
  ADD KEY `orders_customer_phone_idx` (`customer_phone`),
  ADD KEY `orders_is_active_idx` (`is_active`);

--
-- Indexes for table `order_history`
--
ALTER TABLE `order_history`
  ADD PRIMARY KEY (`id`),
  ADD KEY `order_history_order_id_fkey` (`order_id`);

--
-- Indexes for table `order_items`
--
ALTER TABLE `order_items`
  ADD PRIMARY KEY (`id`),
  ADD KEY `order_items_order_id_fkey` (`order_id`),
  ADD KEY `order_items_product_id_fkey` (`product_id`);

--
-- Indexes for table `products`
--
ALTER TABLE `products`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `products_slug_key` (`slug`);

--
-- Indexes for table `purchases`
--
ALTER TABLE `purchases`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `purchases_purchase_code_key` (`purchase_code`),
  ADD KEY `purchases_created_by_id_fkey` (`created_by_id`);

--
-- Indexes for table `purchase_items`
--
ALTER TABLE `purchase_items`
  ADD PRIMARY KEY (`id`),
  ADD KEY `purchase_items_purchase_id_fkey` (`purchase_id`),
  ADD KEY `purchase_items_ingredient_id_fkey` (`ingredient_id`);

--
-- Indexes for table `users`
--
ALTER TABLE `users`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `users_email_key` (`email`);

--
-- AUTO_INCREMENT for dumped tables
--

--
-- AUTO_INCREMENT for table `ingredients`
--
ALTER TABLE `ingredients`
  MODIFY `id` int NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=17;

--
-- AUTO_INCREMENT for table `orders`
--
ALTER TABLE `orders`
  MODIFY `id` int NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=10;

--
-- AUTO_INCREMENT for table `order_history`
--
ALTER TABLE `order_history`
  MODIFY `id` int NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=33;

--
-- AUTO_INCREMENT for table `order_items`
--
ALTER TABLE `order_items`
  MODIFY `id` int NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=14;

--
-- AUTO_INCREMENT for table `products`
--
ALTER TABLE `products`
  MODIFY `id` int NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=15;

--
-- AUTO_INCREMENT for table `purchases`
--
ALTER TABLE `purchases`
  MODIFY `id` int NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT for table `purchase_items`
--
ALTER TABLE `purchase_items`
  MODIFY `id` int NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT for table `users`
--
ALTER TABLE `users`
  MODIFY `id` int NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=4;

--
-- Constraints for dumped tables
--

--
-- Constraints for table `order_history`
--
ALTER TABLE `order_history`
  ADD CONSTRAINT `order_history_order_id_fkey` FOREIGN KEY (`order_id`) REFERENCES `orders` (`id`) ON DELETE CASCADE ON UPDATE CASCADE;

--
-- Constraints for table `order_items`
--
ALTER TABLE `order_items`
  ADD CONSTRAINT `order_items_order_id_fkey` FOREIGN KEY (`order_id`) REFERENCES `orders` (`id`) ON DELETE CASCADE ON UPDATE CASCADE,
  ADD CONSTRAINT `order_items_product_id_fkey` FOREIGN KEY (`product_id`) REFERENCES `products` (`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

--
-- Constraints for table `purchases`
--
ALTER TABLE `purchases`
  ADD CONSTRAINT `purchases_created_by_id_fkey` FOREIGN KEY (`created_by_id`) REFERENCES `users` (`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

--
-- Constraints for table `purchase_items`
--
ALTER TABLE `purchase_items`
  ADD CONSTRAINT `purchase_items_ingredient_id_fkey` FOREIGN KEY (`ingredient_id`) REFERENCES `ingredients` (`id`) ON DELETE RESTRICT ON UPDATE CASCADE,
  ADD CONSTRAINT `purchase_items_purchase_id_fkey` FOREIGN KEY (`purchase_id`) REFERENCES `purchases` (`id`) ON DELETE CASCADE ON UPDATE CASCADE;
COMMIT;

/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
