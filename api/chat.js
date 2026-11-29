const MODEL = process.env.GEMINI_MODEL || "gemini-3.8-flash";

const SYSTEM_PROMPT =
  "Kamu adalah asisten AI yang ramah dan membantu. " +
  "Jawab dengan bahasa yang sama dengan pengguna, jelas, dan ringkas.";

export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Gunakan metode POST." });
  }
  const API_KEY = process.env.GEMINI_API_KEY;
  if (!API_KEY) {
    return res.status(500).json({ error: "GEMINI_API_KEY belum diisi di Vercel." });
  }
  try {
    const { history } = req.body || {};
    if (!Array.isArray(history) || history.length === 0) {
      return res.status(400).json({ error: "Pesan kosong." });
    }
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent`;
    const response = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-goog-api-key": API_KEY },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: SYSTEM_PROMPT }] },
        contents: history.slice(-20).map(m => ({
          role: m.role === "user" ? "user" : "model",
          parts: [{ text: m.text }],
        })),
      }),
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error?.message || "Gagal menghubungi Gemini.");
    const parts = data.candidates?.[0]?.content?.parts || [];
    const reply = parts.map(p => p.text || "").join("") || "(Tidak ada jawaban)";
    return res.status(200).json({ reply });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
}
