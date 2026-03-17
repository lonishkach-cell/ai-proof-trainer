import express from "express";
import tesseract from "tesseract.js";
import fetch from "node-fetch";
import { MongoClient } from "mongodb";

const app = express();
// Increased limit to 10mb to safely handle base64 image uploads
app.use(express.json({ limit: '10mb' })); 
app.use(express.static("./"));

// MongoDB Setup
const uri = process.env.MONGODB_URI;
let usersCollection;

if (uri) {
  const client = new MongoClient(uri);
  const db = client.db("proof-app");
  usersCollection = db.collection("users");
  console.log("Connected to MongoDB");
} else {
  console.warn("No MONGODB_URI provided. Auth will fail.");
}

// Auth Routes
app.post("/register", async (req, res) => {
  if (!usersCollection) return res.json({ ok: false, msg: "מסד נתונים לא מחובר" });
  const { username, password } = req.body;
  try {
    const existingUser = await usersCollection.findOne({ username });
    if (existingUser) return res.json({ ok: false, msg: "שם משתמש קיים" });
    await usersCollection.insertOne({ username, password, progress: [] });
    res.json({ ok: true });
  } catch (error) {
    res.json({ ok: false, msg: "שגיאת שרת" });
  }
});

app.post("/login", async (req, res) => {
  if (!usersCollection) return res.json({ ok: false, msg: "מסד נתונים לא מחובר" });
  const { username, password } = req.body;
  try {
    const user = await usersCollection.findOne({ username });
    if (user && user.password === password) return res.json({ ok: true });
    res.json({ ok: false, msg: "שם משתמש או סיסמה לא נכונים" });
  } catch (error) {
    res.json({ ok: false, msg: "שגיאת שרת" });
  }
});

// OCR Route
app.post("/ocr", async (req, res) => {
  const { imageBase64 } = req.body;
  if (!imageBase64) return res.json({ text: "לא נשלחה תמונה" });
  const b64 = imageBase64.split(",")[1];
  const buffer = Buffer.from(b64, "base64");
  try {
    const result = await tesseract.recognize(buffer, "heb");
    res.json({ text: result.data.text });
  } catch (e) {
    res.json({ text: "שגיאה בחילוץ הטקסט" });
  }
});

// AI Check Route
app.post("/check", async (req, res) => {
  const { problem, steps, claim, reason } = req.body;
  const prompt = `אתה מורה לגיאומטריה. השאלה: ${problem}.\nצעדים עד עכשיו: ${JSON.stringify(steps)}\nצעד חדש: טענה: ${claim}, נימוק: ${reason}\nהחזר JSON בלבד: {"correct":true,"explanation":"...", "hint":"..."}`;
  
  try {
    const response = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${process.env.OPENAI_API_KEY}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        model: "gpt-4o-mini",
        messages: [{ role: "user", content: prompt }],
        max_tokens: 500
      })
    });
    const data = await response.json();
    res.json(JSON.parse(data.choices[0].message.content));
  } catch {
    res.json({ correct: false, explanation: "שגיאה בתקשורת עם ה-AI", hint: "נסה שוב" });
  }
});

// Vercel Export (Replaces app.listen)
if (process.env.NODE_ENV !== 'production') {
  app.listen(3000, () => console.log("Server running on port 3000"));
}
export default app;