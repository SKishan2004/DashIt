import express from "express";
import { GoogleGenerativeAI } from "@google/generative-ai";
import Product from "../models/product.model.js";

const router = express.Router();
const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

router.post("/", async (req, res) => {
  try {
    const { message } = req.body;

    if (!message) {
      return res.status(400).json({ error: "Message is required" });
    }

    // 1️⃣ Fetch products FIRST
    const products = await Product.find({})
      .select("name price category")
      .limit(10);

    const productText = products
      .map(
        (p, index) =>
          `${index + 1}. ${p.name} - ₹${p.price} (${p.category})`
      )
      .join("\n");

    // 2️⃣ Create Gemini model
    const model = genAI.getGenerativeModel({
      model: "models/gemini-2.5-flash",
    });

    // 3️⃣ Build prompt AFTER productText exists
    const prompt = `
You are a shopping assistant for an e-commerce app.

Here are the available products:
${productText}

User question:
${message}

Answer ONLY using the products above.
If a product is not available, politely say so.
`;

    // 4️⃣ Call Gemini
    const result = await model.generateContent(prompt);
    const response = result.response.text();

    res.json({ reply: response });
  } catch (error) {
    console.error("Gemini Error:", error);
    res.status(500).json({ error: "AI response failed" });
  }
});

export default router;
