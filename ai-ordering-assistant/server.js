import 'dotenv/config';
import express from 'express';
import { rateLimit } from 'express-rate-limit';
import { handleCustomerMessage } from './chatbot.js';

const app = express();
app.set('trust proxy', 1);
const PORT = process.env.PORT || 3001;

// JSON parser
app.use(express.json({ limit: '10kb' }));

// Rate limiter untuk endpoint chat
const chatLimiter = rateLimit({
    windowMs: 60 * 1000,
    limit: 20,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    message: {
        success: false,
        error: 'Terlalu banyak permintaan. Silakan coba lagi nanti.'
    }
});

// Health check
app.get('/health', (req, res) => {
    res.status(200).json({
        success: true,
        service: 'AI Ordering Assistant',
        status: 'running'
    });
});

// Chat endpoint
app.post('/api/chat', chatLimiter, async (req, res) => {
    try {
        const question = req.body?.question;

        if (
            typeof question !== 'string' ||
            question.trim().length === 0
        ) {
            return res.status(400).json({
                success: false,
                error: 'Pertanyaan tidak boleh kosong.'
            });
        }

        if (question.length > 1000) {
            return res.status(400).json({
                success: false,
                error: 'Pertanyaan maksimal 1000 karakter.'
            });
        }

        const result = await handleCustomerMessage(question);

        if (!result.success) {
            return res.status(503).json(result);
        }

        return res.status(200).json(result);

    } catch (error) {
        console.error('API Error:', error);

        return res.status(500).json({
            success: false,
            error: 'Terjadi kesalahan pada server.'
        });
    }
});

// JSON parser error handler
app.use((error, req, res, next) => {
    if (error.type === 'entity.too.large') {
        return res.status(413).json({
            success: false,
            error: 'Ukuran request terlalu besar.'
        });
    }

    if (error.type === 'entity.parse.failed') {
        return res.status(400).json({
            success: false,
            error: 'Format JSON tidak valid.'
        });
    }

    console.error('Server Error:', error);

    return res.status(500).json({
        success: false,
        error: 'Terjadi kesalahan pada server.'
    });
});

// Start server
app.listen(PORT, () => {
    console.log(`AI Ordering Assistant berjalan di port ${PORT}`);
});