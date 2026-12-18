const AI_SERVICE_URL =
  process.env.AI_ORDERING_SERVICE_URL ||
  'http://localhost:3001';

export async function askAI(question) {
  const response = await fetch(`${AI_SERVICE_URL}/api/chat`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ question }),
  });

  const result = await response.json().catch(() => ({}));
  if (!response.ok) {
    const error = new Error(result.error || 'AI service error');
    error.status = response.status;
    throw error;
  }

  return result;
}
