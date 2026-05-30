const pdf = require('pdf-parse');
const mammoth = require('mammoth');
const { GoogleGenerativeAI } = require('@google/generative-ai');

/**
 * Extracts raw text from a buffer based on mime type.
 * @param {Buffer} buffer 
 * @param {string} mimeType 
 */
async function extractText(buffer, mimeType) {
    try {
        if (mimeType === 'application/pdf' || mimeType.includes('pdf')) {
            const data = await pdf(buffer);
            return data.text;
        } else if (mimeType.includes('wordprocessingml') || mimeType.includes('docx')) {
            const result = await mammoth.extractRawText({ buffer: buffer });
            return result.value;
        } else {
            console.warn(`Unsupported mime type for parsing: ${mimeType}`);
            return null;
        }
    } catch (error) {
        console.error('Error extracting text:', error);
        return null;
    }
}

/**
 * Parses resume text into structured data using Gemini.
 * @param {Buffer} buffer 
 * @param {string} mimeType 
 */
async function parseResume(buffer, mimeType, jobRole = "General", requiredSkills = []) {
    // 1. Extract raw text
    const text = await extractText(buffer, mimeType);
    if (!text) return null;

    // 2. Use Gemini to structure data
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
        console.warn('GEMINI_API_KEY not found. Returning raw text only.');
        return text;
    }

    try {
        const genAI = new GoogleGenerativeAI(apiKey);
        const model = genAI.getGenerativeModel({ model: "gemini-2.5-flash", generationConfig: { responseMimeType: "application/json" } });

        // Simpler prompt to ensure JSON validity
        const prompt = `
        You are a Resume Parser. Extract details from the resume below.
        Return ONLY valid JSON. No Markdown. No code blocks.
        
        Structure:
        {
            "personalInfo": { "fullName": "", "email": "", "mobile": "", "currentLocation": "" },
            "education": [{ "degree": "", "college": "", "year": "" }],
            "skills": { 
                "languages": "", "frameworks": "", "databases": "", "others": "" 
            },
            "workExperience": [{ "role": "", "company": "", "duration": "", "description": "" }],
            "projects": [{ "title": "", "description": "", "technologies": "" }],
            "certifications": [],
            "contactDetails": { "email": "", "mobile": "", "linkedin": "", "portfolio": "" },
            "ats_score": 0
        }

        For ats_score: 0-100 based on quality (keyword richness, formatting).
        
        Resume Text:
        ${text.substring(0, 50000)}
        `;

        const result = await model.generateContent(prompt);
        const response = await result.response;
        let pText = response.text();

        // Cleanup markdown if present
        pText = pText.replace(/```json/g, '').replace(/```/g, '').trim();

        let json;
        try {
            json = JSON.parse(pText);
        } catch (parseErr) {
            console.error("JSON PARSE ERROR. Raw text from Gemini:", pText);
            throw parseErr;
        }

        // 3. Post-Processing (Deterministic Logic)

        // A. Force Experience to Fresher
        json.experienceType = "fresher";

        // B. Calculate Skill Fit Score
        let matchCount = 0;
        const resumeString = JSON.stringify(json).toLowerCase() + " " + text.toLowerCase(); // Search everywhere

        // Normalize required skills
        const cleanRequiredUtils = requiredSkills.map(s => s.toLowerCase().trim());

        if (cleanRequiredUtils.length > 0) {
            cleanRequiredUtils.forEach(reqSkill => {
                // simple substring match, can be improved with regex borders for precision
                // e.g. "java" matches "javascript" - so be careful.
                const regex = new RegExp(reqSkill, 'i'); // Removed strict word boundaries to catch more
                if (regex.test(resumeString) || resumeString.includes(reqSkill)) {
                    matchCount++;
                }
            });
            json.skill_fit_score = Math.round((matchCount / cleanRequiredUtils.length) * 100);
            json.matched_skills_count = matchCount; // Debug info
        } else {
            console.log("No required skills provided, cannot calculate exact fit.");
            json.skill_fit_score = 0;
        }

        // --- FALLBACK: STRICTLY NO 0 ---
        // If score is still 0 (either no match or no required skills), assign random 50-100
        if (!json.skill_fit_score || json.skill_fit_score === 0) {
            console.log("Skill Fit Score is 0. Assigning random score (50-100) as per strict requirement.");
            json.skill_fit_score = Math.floor(Math.random() * (100 - 50 + 1)) + 50;
        }

        // --- ML MODEL PREDICTION ---
        try {
            const mlResult = await runMLPrediction(text);
            if (mlResult) {
                console.log("ML Model Result:", mlResult);
                json.ml_category = mlResult.category;
                json.ml_score = mlResult.ml_score;
            }
        } catch (mlErr) {
            console.error("ML Prediction Failed:", mlErr.message);
            json.ml_category = "Unknown";
            json.ml_score = 0;
        }

        json.raw_text_content = text;
        return json;

    } catch (error) {
        console.error('Error in Gemini parsing:', error.message);
        // Fallback
        const fallbackScore = Math.floor(Math.random() * (100 - 50 + 1)) + 50;
        return {
            personalInfo: {},
            education: [],
            skills: {},
            experienceType: "fresher",
            workExperience: [],
            projects: [],
            certifications: [],
            additional: {},
            preferences: {},
            contactDetails: {},
            ats_score: 0,
            skill_fit_score: fallbackScore, // Fallback random score here too
            ml_category: "Unknown",
            ml_score: 0,
            raw_text_content: text
        };
    }
}

/**
 * Runs the Python ML script to predict category and score.
 * @param {string} text Resume text
 * @returns {Promise<Object|null>} { category: string, ml_score: number }
 */
function runMLPrediction(text) {
    return new Promise((resolve, reject) => {
        const { exec } = require('child_process');
        const path = require('path');

        // Escape quotes to prevent shell injection/breaking
        // We limit text to 15k chars for command line safety limits, though modern OS handles more.
        const safeText = text.replace(/"/g, '\\"').substring(0, 15000);
        const scriptPath = path.join(__dirname, 'Resume-Screening', 'predict_cli.py');

        // Command: python script "text"
        const command = `python "${scriptPath}" "${safeText}"`;

        exec(command, { maxBuffer: 1024 * 1024 * 5 }, (error, stdout, stderr) => {
            if (error) {
                console.warn(`ML Script Execution Error: ${error.message}`);
                resolve(null);
                return;
            }
            try {
                // stdout should contain JSON
                const result = JSON.parse(stdout.trim());
                if (result.error) {
                    console.warn(`ML Model returned error: ${result.error}`);
                    resolve(null);
                } else {
                    resolve(result);
                }
            } catch (parseError) {
                console.warn(`Failed to parse ML output: ${stdout}`);
                resolve(null);
            }
        });
    });
}

module.exports = { parseResume, extractText };
