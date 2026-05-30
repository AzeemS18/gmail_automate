require('dotenv').config();
const { parseResume } = require('./parser');

async function verifyATS() {
    console.log("Verifying ATS Score Calculation...");

    // Create a dummy PDF buffer (not a real PDF, but extractText might handle it if we mock it or just use a text that fails to parse as PDF but we can inject text?)
    // Actually, `parser.js` uses `pdf-parse`. If we pass a buffer that isn't a PDF, `pdf-parse` will throw.
    // We should try to use a real valid PDF if possible.
    // If not, we can modify parser.js to export the Gemini part separately to test it.
    // OR we can create a minimal valid PDF buffer.

    // Minimal valid PDF header
    const pdfBuffer = Buffer.from('%PDF-1.0\n1 0 obj<</Type/Catalog/Pages 2 0 R>>endobj 2 0 obj<</Type/Pages/Kids[3 0 R]/Count 1>>endobj 3 0 obj<</Type/Page/MediaBox[0 0 3 3]>>endobj\nxref\n0 4\n0000000000 65535 f\n0000000010 00000 n\n0000000060 00000 n\n0000000111 00000 n\ntrailer<</Size 4/Root 1 0 R>>\nstartxref\n178\n%%EOF');

    // BUT `extractText` calls `pdf(buffer)`. IF the buffer is empty content, we get empty text.
    // This makes it hard to test the PROMPT.

    // ALTERNATIVE: Use `index.js` logic on the existing JSON file text? No, that's already parsed.

    // Let's just try to call parseResume with a buffer that pdf-parse might accept, OR relying on the fallback logic NOT triggering if we want to test the API.
    // If we want to test the API, we need text.

    // Hack: Modify `extractText` to return dummy text if buffer checks fail? No.
    // Let's assume the user has a resume. 
    // Wait, the user has `test_parsing.js` which used a string directly against the model. I should adapt THAT.

    try {
        const { GoogleGenerativeAI } = require('@google/generative-ai');
        const apiKey = process.env.GEMINI_API_KEY;
        const genAI = new GoogleGenerativeAI(apiKey);
        const model = genAI.getGenerativeModel({ model: "gemini-2.5-flash" });

        const dummyResumeText = `
        EXPERIENCED SOFTWARE ENGINEER
        John Doe
        john@example.com
        
        Summary: 5 years of experience in React and Node.js.
        Skills: JavaScript, Python, AWS.
        Education: B.S. CS.
        `;

        // Use the EXACT prompt from parser.js to verify it
        const prompt = `
        You are an expert Resume Parser.
        Extract the following details from the resume text provided below.
        Return ONLY a valid JSON object with the following structure:
        {
            "personalInfo": { "fullName": "", "email": "", "mobile": "", "dob": "YYYY-MM-DD", "gender": "", "nationality": "", "maritalStatus": "", "currentLocation": "", "permanentAddress": "" },
            "education": [ { "qualification": "", "college": "", "degree": "", "year": "", "cgpa": "" } ],
            "skills": { "languages": "", "frameworks": "", "databases": "", "others": "" },
            "experienceType": "fresher or experienced",
            "workExperience": [ { "role": "", "company": "", "duration": "", "description": "" } ],
            "projects": [ { "title": "", "description": "", "technologies": "" } ],
            "certifications": [],
            "additional": { "languagesKnown": "", "gaps": "", "relocate": "", "references": "" },
            "preferences": { "roleApplied": "", "location": "", "type": "", "noticePeriod": "", "expectedSalary": "" },
            "contactDetails": { "email": "", "mobile": "", "linkedin": "", "portfolio": "" },
            "ats_score": "number 0-100"
        }
        
        IMPORTANT: result.ats_score MUST be a number between 0 and 100. Analyze the resume quality, keyword density, and formatting to generate this score. Do NOT return null or 0 unless the resume is empty.

        Resume Text:
        ${dummyResumeText} 
        `;

        console.log("Sending prompt to Gemini...");
        const result = await model.generateContent(prompt);
        const response = await result.response;
        let text = response.text();

        text = text.replace(/```json/g, '').replace(/```/g, '').trim();
        const json = JSON.parse(text);

        console.log("Parsed ATS Score:", json.ats_score);

        if (Number(json.ats_score) > 0) {
            console.log("SUCCESS: ATS Score > 0");
        } else {
            console.error("FAILURE: ATS Score is 0 or invalid");
        }

    } catch (e) {
        console.error("Error:", e);
        if (e.response) {
            console.error("Response Error Data:", JSON.stringify(e.response, null, 2));
        }
    }
}

verifyATS();
