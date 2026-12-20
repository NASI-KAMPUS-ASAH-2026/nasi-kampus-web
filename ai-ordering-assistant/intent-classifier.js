import 'dotenv/config';
import { GoogleGenAI } from '@google/genai';

const apiKey = (process.env.GEMINI_API_KEY || '').trim();
const isVertexExpressKey = apiKey.startsWith('AQ.');

const ai = new GoogleGenAI({
    apiKey,
    ...(isVertexExpressKey ? { vertexai: true } : {}),
});

async function generateWithRetry(prompt, maxRetries = 3) {
    for (let attempt = 1; attempt <= maxRetries; attempt++) {
        try {
            return await ai.models.generateContent({
                model: 'gemini-3.1-flash-lite',
                contents: prompt,
                config: {
                    temperature: 0,
                },
            });
        } catch (error) {
            if (attempt === maxRetries) throw error;

            console.log(`Percobaan ulang ${attempt}/${maxRetries}...`);

            await new Promise(resolve =>
                setTimeout(resolve, 2000 * attempt)
            );
        }
    }
}

export async function classifyIntent(question) {
    const prompt = `
    Kamu adalah sistem klasifikasi pesan pelanggan Nasi Kampus Samarinda.

    Pilih salah satu intent:

    ORDERING_GUIDANCE:
    Jika pelanggan bertanya cara memesan atau menyatakan
    ingin memesan makanan melalui website.

    OUT_OF_SCOPE:
    Jika pesan tidak berkaitan dengan pemesanan.

    Contoh ORDERING_GUIDANCE:
    - Bagaimana cara memesan makanan?
    - Min, saya mau order nasi kampus.
    - Kak, mau pesan dong.
    - Gimana cara beli makanannya?

    Contoh OUT_OF_SCOPE:
    - Siapa presiden Indonesia?
    - Buatkan saya puisi.

    Klasifikasikan berdasarkan maksud pesan.
    Jangan menjawab pertanyaan.

    Pesan pelanggan:
    
    ${JSON.stringify(question)}

    Output hanya:
    ORDERING_GUIDANCE atau OUT_OF_SCOPE.
    `;

    const response = await generateWithRetry(prompt);
    const result = response.text.trim();

    if (
        result !== 'ORDERING_GUIDANCE' &&
        result !== 'OUT_OF_SCOPE'
    ) {
        throw new Error('Hasil klasifikasi tidak valid: ' + result);
    }

    return result;
}