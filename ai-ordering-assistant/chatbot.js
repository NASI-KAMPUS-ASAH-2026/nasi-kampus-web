import { classifyIntent } from './intent-classifier.js';
import { getResponse } from './knowledge-base.js';

export async function handleCustomerMessage(question) {
    try {
        // Validasi input
        if (
            typeof question !== 'string' ||
            question.trim().length === 0
        ) {
            throw new Error('Pertanyaan tidak boleh kosong.');
        }
        
        // Klasifikasi pertanyaan menggunakan Gemini
        const intent = await classifyIntent(question);

        // Ambil jawaban resmi dari Knowledge Base
        const answer = getResponse(intent);

        return {
            success: true,
            intent,
            answer
        };
    } catch (error) {
        console.error('Chatbot Error:', error);

        return {
            success: false,
            intent: null,
            answer: 'Maaf, layanan AI Ordering Assistant sedang mengalami gangguan. Silakan coba beberapa saat lagi.'
        };
    }
}