import "dotenv/config";
import express from "express";
import multer from "multer";
import fs from "fs";
// 🔽 INI ADALAH CARA IMPOR YANG BENAR
import { GoogleGenAI } from "@google/genai";

const app = express();
const upload = multer({ dest: "uploads/" });

// 🔑 Inisialisasi client
const genAI = new GoogleGenAI(process.env.GEMINI_API_KEY);
// ⚠️ NAMA MODEL DIPERBARUI ke model flash multimodal yang benar
const GEMINI_MODEL = "gemini-1.5-flash-latest";

app.use(express.json());

// --- Fungsi utilitas untuk menghapus file dengan aman ---
// (Praktik yang baik agar 'finally' tidak crash jika file tidak ada)
const safeUnlink = (path) => {
  try {
    if (fs.existsSync(path)) {
      fs.unlinkSync(path);
    }
  } catch (err) {
    console.error(`Gagal menghapus file sementara: ${path}`, err);
  }
};

// 🧠 Generate teks
app.post("/generate-text", async (req, res) => {
  const { prompt } = req.body;
  if (!prompt) {
    return res.status(400).json({ error: "Prompt tidak boleh kosong." });
  }

  try {
    const model = genAI.getGenModel({ model: GEMINI_MODEL });
    const result = await model.generateContent(prompt);
    res.status(200).json({ result: result.response.text() });
  } catch (e) {
    console.error("Error /generate-text:", e);
    res.status(500).json({ error: e.message });
  }
});

// 🖼️ Generate dari gambar
app.post("/generate-from-image", upload.single("image"), async (req, res) => {
  const { prompt } = req.body;
  const file = req.file;

  if (!file) {
    return res.status(400).json({ error: "File gambar tidak ditemukan." });
  }

  try {
    const base64Image = fs.readFileSync(file.path, { encoding: "base64" });

    const model = genAI.getGenModel({ model: GEMINI_MODEL });
    const result = await model.generateContent([
      { text: prompt ?? "Jelaskan apa yang ada di gambar ini." },
      {
        inlineData: {
          mimeType: file.mimetype,
          data: base64Image,
        },
      },
    ]);

    res.status(200).json({ result: result.response.text() });
  } catch (e) {
    console.error("Error /generate-from-image:", e);
    res.status(500).json({ error: e.message });
  } finally {
    safeUnlink(file.path);
  }
});

// 📄 Generate dari dokumen
app.post(
  "/generate-from-document",
  upload.single("document"),
  async (req, res) => {
    const { prompt } = req.body;
    const file = req.file;

    if (!file) {
      return res.status(400).json({ error: "File dokumen tidak ditemukan." });
    }

    try {
      const base64Document = fs.readFileSync(file.path, { encoding: "base64" });

      const model = genAI.getGenModel({ model: GEMINI_MODEL });
      const result = await model.generateContent([
        { text: prompt ?? "Tolong buatkan ringkasan dari dokumen berikut ini." },
        {
          inlineData: {
            mimeType: file.mimetype,
            data: base64Document,
          },
        },
      ]);

      res.status(200).json({ result: result.response.text() });
    } catch (e) {
      console.error("Error /generate-from-document:", e);
      res.status(500).json({ error: e.message });
    } finally {
      safeUnlink(file.path);
    }
  }
);

// 🎧 [BARU] Generate dari audio
app.post("/generate-from-audio", upload.single("audio"), async (req, res) => {
  const { prompt } = req.body;
  const file = req.file;

  if (!file) {
    return res.status(400).json({ error: "File audio tidak ditemukan." });
  }

  try {
    const base64Audio = fs.readFileSync(file.path, { encoding: "base64" });

    const model = genAI.getGenModel({ model: GEMINI_MODEL });
    const result = await model.generateContent([
      { text: prompt ?? "Tolong buatkan transkrip atau ringkasan dari audio ini." },
      {
        inlineData: {
          mimeType: file.mimetype,
          data: base64Audio,
        },
      },
    ]);

    res.status(200).json({ result: result.response.text() });
  } catch (e) {
    console.error("Error /generate-from-audio:", e);
    res.status(500).json({ error: e.message });
  } finally {
    safeUnlink(file.path);
  }
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`🚀 Server is running on port ${PORT}`));