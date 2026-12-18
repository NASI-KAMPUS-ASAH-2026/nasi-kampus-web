
import 'dotenv/config';
import { GoogleGenAI } from '@google/genai';

// Inisialisasi Gemini
const ai = new GoogleGenAI({
    apiKey: process.env.GEMINI_API_KEY,
});

// Fungsi untuk menguji koneksi Gemini
async function testGemini() {
    try {
        console.log('Menghubungkan ke Gemini API...');
        
        const response = await ai.interactions.create({
            model: 'gemini-3.8-flash',
            input: 'Halo Gemini! Perkenalkan dirimu secara singkat dalam bahasa Indonesia.',
        });
        
        console.log('\n=== JAWABAN GEMINI ===');
        console.log(response.output_text);
    } catch (error) {
        console.error('Gagal menghubungkan ke Gemini:');
        console.error(error.message);
    }
}

testGemini();