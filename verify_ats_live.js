require('dotenv').config();
const { GoogleGenerativeAI } = require('@google/generative-ai');

async function verifyLive() {
    console.log("Verifying ATS Score with gemini-2.5-flash...");
    const apiKey = process.env.GEMINI_API_KEY;
    const genAI = new GoogleGenerativeAI(apiKey);
    const model = genAI.getGenerativeModel({ model: "gemini-2.5-flash" });

    const dummyResume = `
    Jane Doe
    Software Engineer
    5 years of experience in React, Node.js.
    Education: B.S. Computer Science.
    `;

    const prompt = `
    You are an expert Resume Parser.
    Extract the following details from the resume text provided below.
    Return ONLY a valid JSON object with the following structure:
    {
        "personalInfo": {},
        "ats_score": "number 0-100"
    }
    
    IMPORTANT: result.ats_score MUST be a number between 0 and 100. Analyze the resume quality, keyword density, and formatting to generate this score. Do NOT return null or 0 unless the resume is empty.

    Resume Text:
    ${dummyResume}
    `;

    try {
        const result = await model.generateContent(prompt);
        const response = await result.response;
        const text = response.text().replace(/```json/g, '').replace(/```/g, '').trim();
        console.log("Response:", text);
    } catch (e) {
        console.error("Error:", e);
    }
}

verifyLive();
