require('dotenv').config();
const { GoogleGenerativeAI } = require('@google/generative-ai');

async function listModels() {
    console.log("Using API Key:", process.env.GEMINI_API_KEY ? "Present..." : "MISSING");
    const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
    console.log("Testing models...");

    const variants = [
        'gemini-2.5-flash',
        'gemini-2.5-flash'
    ];

    for (const m of variants) {
        try {
            console.log(`Testing '${m}'...`);
            const model = genAI.getGenerativeModel({ model: m });
            const res = await model.generateContent("Test");
            console.log(`✅ Model '${m}' works!`);
            return;
        } catch (e) {
            console.log(`❌ Model '${m}' failed:`);
            console.log(e.message);
        }
    }
}

listModels();
