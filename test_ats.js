require('dotenv').config();
const { parseResume } = require('./parser');
const fs = require('fs');

async function verifyATS() {
    console.log("Verifying ATS Score Calculation...");

    // We need a dummy resume text to trigger the model
    // Using a simple buffer mock or loading the parser's logic if possible
    // Since parseResume expects buffer and mimeType, we'll try to find a PDF or mock one.
    // We can just use the verify logic from before but specific to checking > 0.

    // Let's use the pdf-parse test file if available or create a simple dummy buffer
    const pdfPath = './node_modules/pdf-parse/test/data/01-valid.pdf';

    if (fs.existsSync(pdfPath)) {
        const buffer = fs.readFileSync(pdfPath);
        const mimeType = 'application/pdf';

        try {
            const result = await parseResume(buffer, mimeType);

            // Check ATS Score
            // Note: The parser logic now returns the flattened structure? 
            // NO, `parser.js` returns the nested object. `index.js` does the flattening.
            // So we check `result.ats_score`.

            console.log("Returned ATS Score:", result.ats_score);

            const score = Number(result.ats_score);
            if (!isNaN(score) && score > 0) {
                console.log("SUCCESS: ATS Score is valid and > 0.");
            } else {
                console.error("FAILURE: ATS Score is 0 or invalid.");
            }

            // Check keys
            if (result.personalInfo) {
                console.log("SUCCESS: Structure contains personalInfo.");
            } else {
                console.error("FAILURE: Structure missing personalInfo.");
            }

        } catch (e) {
            console.error("Error during verification:", e);
        }
    } else {
        console.log("No test PDF found. Please provide a path.");
    }
}

verifyATS();
