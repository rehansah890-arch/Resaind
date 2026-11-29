// =====================================================
//  Server sederhana untuk Website Chatbot AI (Gemini)
//  Tidak perlu install library apa pun — cukup Node.js 20.6+
//  Jalankan dengan:  node --env-file=.env server.js
// =====================================================

const http = require("http");
const fs = require("fs");
const path = require("path");

const PORT = process.env.PORT || 3000;
const API_KEY = process.env.GEMINI_API_KEY;
const MODEL = process.env.GEMINI_MODEL || "gemini-2.5-flash";

// Kepribadian chatbot — silakan ubah sesukamu
const SYSTEM_PROMPT =
  "Kamu adalah asisten AI yang ramah dan membantu. " +
  "Jawab dengan bahasa yang sama dengan pengguna, jelas, dan ringkas.";

if (!API_KEY) {
  console.error("❌ GEMINI_API_KEY belum diisi. Buat file .env dulu (lihat README).");
  process.exit(1);
}

// Kirim riwayat chat ke Gemini dan ambil jawabannya
async function askGemini(history) {
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent`;

  const res = await fetch(url, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-goog-api-key": API_KEY,
    },
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: SYSTEM_PROMPT }] },
      contents: history.map(m => ({
        role: m.role === "user" ? "user" : "model",
        parts: [{ text: m.text }],
      })),
    }),
  });

  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error?.message || "Gagal menghubungi Gemini.");
  }

  const parts = data.candidates?.[0]?.content?.parts || [];
  return parts.map(p => p.text || "").join("") || "(Tidak ada jawaban)";
}

const server = http.createServer(async (req, res) => {
  // Halaman utama
  if (req.method === "GET" && (req.url === "/" || req.url === "/index.html")) {
    const html = fs.readFileSync(path.join(__dirname, "index.html"));
    res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
    return res.end(html);
  }

  // Endpoint chat
  if (req.method === "POST" && req.url === "/api/chat") {
    let body = "";
    req.on("data", chunk => (body += chunk));
    req.on("end", async () => {
      res.setHeader("Content-Type", "application/json");
      try {
        const { history } = JSON.parse(body);
        if (!Array.isArray(history) || history.length === 0) {
          res.writeHead(400);
          return res.end(JSON.stringify({ error: "Pesan kosong." }));
        }
        const reply = await askGemini(history.slice(-20)); // kirim 20 pesan terakhir saja
        res.writeHead(200);
        res.end(JSON.stringify({ reply }));
      } catch (err) {
        console.error(err);
        res.writeHead(500);
        res.end(JSON.stringify({ error: err.message }));
      }
    });
    return;
  }

  res.writeHead(404);
  res.end("Tidak ditemukan");
});

server.listen(PORT, () => {
  console.log(`✅ Chatbot jalan di http://localhost:${PORT}`);
});
