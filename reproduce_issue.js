require('dotenv').config();
const { GoogleGenerativeAI } = require('@google/generative-ai');

async function reproduce() {
    console.log("Attempting to reproduce ATS score failure...");
    const apiKey = process.env.GEMINI_API_KEY;
    const genAI = new GoogleGenerativeAI(apiKey);
    const model = genAI.getGenerativeModel({ model: "gemini-2.5-flash" });

    // The raw text from the user's failed JSON
    const resumeText = `
V Jayasenthilnathan
vjayasenthilnathan@gmail.com|Phone: +91 7010935964|LinkedIn: Jayasenthilnathan V
Hosur- 635 109
Personal Information
Date of Birth:17 March 2004Gender:Male
Nationality:IndianLanguages Known:English, Tamil, Hindi
Objective
An engineering student with a strong foundation in Production Engineering, seeking to contribute to
innovative solutions. Driven by a passion for technology, process improvement, and real-world problem-
solving. Committed to continuous learning and delivering impactful results.
Education
•B.E. Production Engineering, PSG College of Technology, Coimbatore.2022–26
CGPA:8.16
•Higher Secondary (CBSE), Sri Vijay Vidyashram, Hosur.2020–22
Percentage:92.8%
•Secondary School (CBSE), Sri Chaitanya Techno School, Hosur.2019–20
Percentage:92.2%
Areas of Interest
•Supply Chain Management•Product lifecycle management
•Production and Operations Management•Lean Manufacturing
•Welding and Forming•CAD/CAM/CAE
Technical Skills
Software:Creo, SolidWorks, Siemens NX, ANSYS Workbench, Power BI, Automation Studio, Matlab
Platforms:Arduino UNO, Raspberry Pi
Programming:MySQL (learning), Python (learning)
Office Tools:MS Office, Google Workspace, Adobe Tools
Projects
•Pneumatic Gripper Mechanism
Designed a compressed-air-driven pick-and-place system for automated material handling. De-
veloped to improve accuracy and reduce manual intervention in repetitive assembly processes.
2025
•Automated Mint and Coriander Packing Machine
Developing a semi-automated packaging system under the CMRG scheme. Focused on optimizing
speed, reducing wastage, and improving efficiency in FMCG packaging operations.
2025
•Portable Peanut Decorticator
Innovated a compact device for efficient peanut shell removal, recognized as an award-winning
start-up idea.  Engineered for rural and small-scale industries to enhance productivity with
minimal power consumption.
2024
•Fixture Design
Created a precision welding fixture for bent pipes to ensure accurate alignment and robust joints.
Incorporated ergonomic and safety considerations for operator-friendly assembly.
2024
•Automatic Scissor Cutter
Built a four-bar linkage-based cutting mechanism to automate repetitive cutting tasks. Improved
cutting speed and consistency while minimizing manual effort.
2023

Conference Proceedings & Publications
•“Optimizing Dark Supply Chains in Cold Chain Logistics using XGBoost” -MAT Journal2025
•“Numerical Investigations on Resistance Spot Welding of ASS 316L” -NIT-ICOFT2024
•“Tensile Properties of ABS-M30 FDM Parts using RSM and GA” -AMMASRI-252024
•“Design of a Unidirectional Valve for Pipeline Media Flow” -NIT-ICOFT2024
Industry Exposure
•Summer Internship - AVTEC Limited (CK Birla Group)
Worked on the design and development of gearbox components, supporting 3D
modeling, tolerance analysis, and detailed engineering drawings.  Gained hands-on
exposure to transmission systems, manufacturing processes, and quality checks. As-
sisted in prototype evaluations and collaborated with the design team to enhance
product reliability and performance.
May–June 2025
•Caterpillar - Inside the Machine:
Selected among the top 10 in the entire institution for hands-on technical and
manufacturing experience.
Mar 2025
•In-plant Training - Titan (Watch Division)Jan 2024
Positions of Responsibility & Activities
•Team Captain-CATERPILLAR AUTONOMY CHALLENGE- 20252025-26
•Vehicle Dynamics Team - E-Baja Bhais2023-24
•Core Member -DD ROBOCON’24(IIT Delhi, Final Round Qualified)2023-24
•Brakes TeamLead- E-Baja Bhais2024-25
•Senior Executive - Society of Manufacturing Engineers(SME)Student’s chapter2024-25
•Head of Design - English Literary Society, Book Readers Club2024-25
•Member - NSS, Youth Outreach club (Manavar illam)2023-26
Achievements
•
Qualified -GATE 2025(PI - Production and Industrial Engineering).2025
•
Best Start-up Idea Award by Idea Pattarai - “Portable Peanut Decorticator”.2024
•
2nd Place - YUGAM Paper Presentation on RSW, Kumaraguru College of Technology.2024
•
2nd Place - Robotics Premier League (RPL), PSG Tech.2023
•
4th Place - ROBOVERSE, Mechatrons 2K24, CIT, Coimbatore.2023
    `;

    const prompt = `
        You are an expert Resume Parser.
        Extract the following details from the resume text provided below.
        Return ONLY a valid JSON object with the following structure:
        {
            "personalInfo": {
                "fullName": "",
                "email": "",
                "mobile": "",
                "dob": "YYYY-MM-DD",
                "gender": "",
                "nationality": "",
                "maritalStatus": "",
                "currentLocation": "",
                "permanentAddress": ""
            },
            "education": [
                {
                    "qualification": "",
                    "college": "",
                    "degree": "",
                    "year": "",
                    "cgpa": ""
                }
            ],
            "skills": {
                "languages": "",
                "frameworks": "",
                "databases": "",
                "others": ""
            },
            "experienceType": "fresher or experienced",
            "workExperience": [
                {
                    "role": "",
                    "company": "",
                    "duration": "",
                    "description": ""
                }
            ],
            "projects": [
                {
                    "title": "",
                    "description": "",
                    "technologies": ""
                }
            ],
            "certifications": [],
            "additional": {
                "languagesKnown": "",
                "gaps": "",
                "relocate": "",
                "references": ""
            },
            "preferences": {
                "roleApplied": "",
                "location": "",
                "type": "",
                "noticePeriod": "",
                "expectedSalary": ""
            },
            "contactDetails": {
                "email": "",
                "mobile": "",
                "linkedin": "",
                "portfolio": ""
            },
            "ats_score": "number 0-100"
        }
        
        IMPORTANT: result.ats_score MUST be a number between 0 and 100. Analyze the resume quality, keyword density, and formatting to generate this score. Do NOT return null or 0 unless the resume is empty.

        Resume Text:
        ${resumeText.substring(0, 100000)} 
        `;

    try {
        console.log("Sending request to Gemini...");
        const result = await model.generateContent(prompt);
        const response = await result.response;
        console.log("Raw Response:", response.text());

        let pText = response.text();
        pText = pText.replace(/```json/g, '').replace(/```/g, '').trim();
        const json = JSON.parse(pText);
        console.log("Parsed JSON ATS Score:", json.ats_score);

    } catch (error) {
        console.error("FAILED.");
        console.error("Error Message:", error.message);
        if (error.response) {
            console.error("Error Details:", JSON.stringify(error.response, null, 2));
        }
    }
}

reproduce();
