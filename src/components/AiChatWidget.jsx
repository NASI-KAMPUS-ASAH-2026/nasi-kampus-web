import { useEffect, useRef, useState } from 'react';
import Icon from './Icon';

const QUICK_QUESTIONS = [
  'Bagaimana cara memesan makanan?',
  'Apa saja menu nasi kotak yang tersedia?',
  'Bagaimana sistem pembayaran DP dan pelunasan?',
];

async function sendMessageToAI(question) {
  const response = await fetch('/api/ai/chat', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ question }),
  });

  const result = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(result.error || 'Gagal menghubungi AI');
  }
  return result.answer;
}

export default function AiChatWidget() {
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [messages, setMessages] = useState([
    {
      role: 'ai',
      text: 'Halo! Saya Asisten Pemesanan Nasi Kampus Samarinda. Ada yang bisa saya bantu seputar menu, cara pesan, atau pembayaran?',
    },
  ]);

  const listEndRef = useRef(null);

  useEffect(() => {
    if (open) {
      listEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, open]);

  const handleSend = async (textToSend) => {
    const question = (textToSend ?? input).trim();
    if (!question || loading) return;

    setInput('');
    setMessages((prev) => [...prev, { role: 'user', text: question }]);
    setLoading(true);

    try {
      const answer = await sendMessageToAI(question);
      setMessages((prev) => [...prev, { role: 'ai', text: answer }]);
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        {
          role: 'ai',
          isError: true,
          text: err.message || 'Maaf, layanan AI sedang tidak tersedia. Silakan coba lagi nanti.',
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="ai-chat-fab-wrap">
      {open && (
        <div
          role="dialog"
          aria-label="Asisten Pemesanan AI"
          className="ai-chat-dialog"
          style={{
            width: 'min(360px, calc(100vw - 24px))',
            height: 460,
            marginBottom: 12,
            borderRadius: 16,
            background: 'var(--color-surface, #ffffff)',
            border: '1px solid var(--color-border, #e2e8f0)',
            boxShadow: '0 16px 40px rgba(0, 0, 0, 0.22)',
            display: 'flex',
            flexDirection: 'column',
            overflow: 'hidden',
          }}
        >
          {/* Header */}
          <div
            style={{
              padding: '12px 16px',
              background: 'var(--color-primary, #ea580c)',
              color: '#fff',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <Icon name="sparkle" size={18} />
              <div>
                <div style={{ fontWeight: 700, fontSize: 14, lineHeight: 1.2 }}>AI Ordering Assistant</div>
                <div style={{ fontSize: 11, opacity: 0.9 }}>Nasi Kampus Samarinda</div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Tutup chat AI"
              style={{
                background: 'rgba(255,255,255,0.18)',
                border: 'none',
                color: '#fff',
                width: 28,
                height: 28,
                borderRadius: '50%',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                cursor: 'pointer',
              }}
            >
              <Icon name="close" size={16} />
            </button>
          </div>

          {/* Messages */}
          <div
            style={{
              flex: 1,
              overflowY: 'auto',
              padding: 14,
              display: 'flex',
              flexDirection: 'column',
              gap: 10,
              background: 'var(--color-surface-subtle, #f8fafc)',
            }}
          >
            {messages.map((m, idx) => (
              <div
                key={idx}
                style={{
                  alignSelf: m.role === 'user' ? 'flex-end' : 'flex-start',
                  maxWidth: '85%',
                  padding: '9px 12px',
                  borderRadius: 12,
                  fontSize: 13,
                  lineHeight: 1.45,
                  whiteSpace: 'pre-wrap',
                  background:
                    m.role === 'user'
                      ? 'var(--color-primary, #ea580c)'
                      : m.isError
                        ? '#fef2f2'
                        : 'var(--color-surface, #ffffff)',
                  color:
                    m.role === 'user'
                      ? '#fff'
                      : m.isError
                        ? '#b91c1c'
                        : 'var(--color-text-main, #1e293b)',
                  border:
                    m.role === 'user'
                      ? 'none'
                      : `1px solid ${m.isError ? '#fecaca' : 'var(--color-border, #e2e8f0)'}`,
                }}
              >
                {m.text}
              </div>
            ))}

            {messages.length === 1 && !loading && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6, marginTop: 4 }}>
                <span style={{ fontSize: 11, color: 'var(--color-text-muted, #64748b)' }}>Pertanyaan cepat:</span>
                {QUICK_QUESTIONS.map((q) => (
                  <button
                    key={q}
                    type="button"
                    onClick={() => handleSend(q)}
                    style={{
                      textAlign: 'left',
                      fontSize: 12,
                      padding: '6px 10px',
                      borderRadius: 8,
                      border: '1px solid var(--color-border, #cbd5e1)',
                      background: 'var(--color-surface, #fff)',
                      color: 'var(--color-text-main, #1e293b)',
                      cursor: 'pointer',
                    }}
                  >
                    {q}
                  </button>
                ))}
              </div>
            )}

            {loading && (
              <div style={{ alignSelf: 'flex-start', fontSize: 12, color: 'var(--color-text-muted, #64748b)', padding: '4px 8px' }}>
                AI sedang mengetik...
              </div>
            )}
            <div ref={listEndRef} />
          </div>

          {/* Input */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSend();
            }}
            style={{
              padding: 10,
              borderTop: '1px solid var(--color-border, #e2e8f0)',
              background: 'var(--color-surface, #ffffff)',
              display: 'flex',
              gap: 8,
            }}
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Tulis pertanyaan Anda..."
              disabled={loading}
              style={{
                flex: 1,
                padding: '8px 12px',
                borderRadius: 10,
                border: '1px solid var(--color-border, #cbd5e1)',
                fontSize: 13,
                background: 'var(--color-surface, #fff)',
                color: 'var(--color-text-main, #1e293b)',
              }}
            />
            <button
              type="submit"
              disabled={loading || !input.trim()}
              className="btn btn-primary btn-sm"
              style={{ minHeight: 36, padding: '0 14px', borderRadius: 10 }}
            >
              Kirim
            </button>
          </form>
        </div>
      )}

      {/* Floating Toggle Button */}
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-label="Buka Asisten Pemesanan AI"
        style={{
          height: 48,
          padding: '0 16px',
          borderRadius: 999,
          border: 'none',
          background: 'var(--color-primary, #ea580c)',
          color: '#fff',
          boxShadow: '0 8px 20px rgba(234, 88, 12, 0.35)',
          display: 'inline-flex',
          alignItems: 'center',
          gap: 8,
          fontWeight: 600,
          fontSize: 13,
          cursor: 'pointer',
          marginLeft: 'auto',
        }}
      >
        <Icon name={open ? 'close' : 'sparkle'} size={18} />
        <span>{open ? 'Tutup AI' : 'Tanya AI'}</span>
      </button>
    </div>
  );
}
