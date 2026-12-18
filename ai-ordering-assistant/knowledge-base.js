export const knowledgeBase = {
    ORDERING_GUIDANCE: {
        message: `
        Untuk memesan makanan di Nasi Kampus Samarinda,
        ikuti 3 langkah berikut:
        
        Step 1 — Pilih Produk
        Buka website Nasi Kampus, kemudian lihat katalog
        dan pilih produk makanan yang kamu inginkan.
        
        Step 2 — Checkout Pesanan
        Masukkan produk ke keranjang, tentukan jumlah,
        isi informasi yang diperlukan, kemudian selesaikan checkout.

        Step 3 — Konfirmasi melalui WhatsApp
        Setelah checkout, tekan tombol WhatsApp yang tersedia
        di website untuk melanjutkan konfirmasi pesanan.
        Selanjutnya, ikuti instruksi pembayaran dari Admin.

        Catatan:
        Menekan tombol WhatsApp bukan berarti pembayaran
        sudah terverifikasi. Pembayaran mengikuti instruksi Admin.
        `.trim()
    },
    
    OUT_OF_SCOPE: {
        message: `
        Maaf, saya adalah AI Ordering Assistant Nasi Kampus Samarinda.

        Saya dapat membantu menjelaskan cara melakukan
        pemesanan melalui website Nasi Kampus.

        Silakan tanyakan:
        "Bagaimana cara memesan makanan?"
        `.trim()
    }
};

export function getResponse(intent) {
    return knowledgeBase[intent]?.message
    ?? knowledgeBase.OUT_OF_SCOPE.message;
}
