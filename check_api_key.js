require('dotenv').config();
const { GoogleGenerativeAI } = require('@google/generative-ai');

async function checkKey() {
    console.log("Checking API Key...");
    const apiKey = process.env.GEMINI_API_KEY;

    if (!apiKey) {
        console.error("No API Key found in environment variables.");
        return;
    }

    console.log(`Key found: ${apiKey.substring(0, 5)}...`);

    try {
        const genAI = new GoogleGenerativeAI(apiKey);
        const model = genAI.getGenerativeModel({ model: "gemini-2.5-flash" });

        // Simple generation test
        console.log("Attempting to generate content...");
        const result = await model.generateContent("Hello");
        const response = await result.response;
        console.log("Success! API responded:", response.text());

    } catch (error) {
        console.error("API Key Check Failed!");
        console.error("Error Message:", error.message);
        if (error.response) {
            console.error("Full Error Response:", JSON.stringify(error.response, null, 2));
        }
    }
}

checkKey();
