import express from 'express';
import { askAI } from '../services/ai-ordering.service.js';

const router = express.Router();

router.post('/chat', async (req, res) => {
  try {
    const { question } = req.body;
    if (typeof question !== 'string' || question.trim().length === 0) {
      return res.status(400).json({
        success: false,
        error: 'Pertanyaan tidak boleh kosong.',
      });
    }

    const result = await askAI(question.trim());
    return res.status(200).json(result);
  } catch (error) {
    console.error('AI Chat Error:', error);
    return res.status(error.status || 500).json({
      success: false,
      error: error.status
        ? error.message
        : 'Layanan AI sedang tidak tersedia.',
    });
  }
});

export default router;
