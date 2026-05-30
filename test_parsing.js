require('dotenv').config();
const { GoogleGenerativeAI } = require('@google/generative-ai');

async function testGemini() {
    console.log('Testing Gemini API integration...');
    const apiKey = process.env.GEMINI_API_KEY;

    if (!apiKey) {
        console.error('ERROR: GEMINI_API_KEY is missing in .env');
        return;
    }
    console.log('Key loaded:', apiKey.slice(0, 5) + '...' + apiKey.slice(-4));

    try {
        const genAI = new GoogleGenerativeAI(apiKey);
        // Use flash as it is the standard free model
        const model = genAI.getGenerativeModel({ model: "gemini-2.5-flash" });

        const dummyResume = `
        Jane Doe
        jane.doe@example.com
        123-456-7890
        
        EXPERIENCE
        Software Engineer at Tech Corp (2020-2023)
        - Built web apps using generic tools.
        
        EDUCATION
        B.Sc. Computer Science, State University (2016-2020)
        
        SKILLS
        JavaScript, Node.js, SQL
        `;

        const prompt = `
        You are an expert Resume Parser. 
        Extract the following details from the resume text provided below.
        Return ONLY a valid JSON object with the following keys:
        - name
        - email
        - phone
        - education
        - experience
        - skills
        - certifications
        - achievements
        - ats_score (number, 0-100)
        
        Resume Text:
        ${dummyResume}
        `;

        const result = await model.generateContent(prompt);
        const response = await result.response;
        let text = response.text();
        console.log('Raw Response:', text);

        // Clean and parse
        text = text.replace(/```json/g, '').replace(/```/g, '').trim();
        const json = JSON.parse(text);
        console.log('Parsed JSON:', JSON.stringify(json, null, 2));
        console.log('SUCCESS: Gemini API is working and returning structured data.');

    } catch (e) {
        console.error('FAILED: Error calling Gemini API:', e.toString());
        if (e.response) {
            console.error('Response status:', e.response.status);
            console.error('Response data:', JSON.stringify(e.response, null, 2));
        }
    }
}

testGemini();
