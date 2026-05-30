const fs = require('fs');
const path = require('path');
const { exec } = require('child_process');
require('dotenv').config();
const { createClient } = require('@supabase/supabase-js');

const supabase = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_KEY);

const PENDING_DIR = path.join(__dirname, 'pending_review');
const PREDICT_SCRIPT = path.join(__dirname, 'Resume-Screening', 'predict_cli.py');

async function runMLPrediction(text) {
    return new Promise((resolve, reject) => {
        const safeText = text.replace(/"/g, '\\"').substring(0, 15000);
        const command = `python "${PREDICT_SCRIPT}" "${safeText}"`;

        exec(command, { maxBuffer: 1024 * 1024 * 5 }, (error, stdout, stderr) => {
            if (error) {
                // console.error(`Error: ${error.message}`); // Reduce noise
                resolve(null);
                return;
            }
            try {
                const result = JSON.parse(stdout.trim());
                if (result.error) resolve(null);
                else resolve(result);
            } catch (e) {
                resolve(null);
            }
        });
    });
}

async function updateSupabase(id, aiAnalysis) {
    if (!id) return;
    const { error } = await supabase
        .from('applications')
        .update({ ai_analysis: JSON.stringify(aiAnalysis) })
        .eq('id', id);

    if (error) console.error(`Failed to update DB for ${id}:`, error.message);
    else console.log(`DB Updated for ${id}`);
}

async function main() {
    if (!fs.existsSync(PENDING_DIR)) {
        console.log("No pending_review folder found.");
        return;
    }

    const files = fs.readdirSync(PENDING_DIR).filter(f => f.endsWith('.json'));
    console.log(`Found ${files.length} files to process...`);

    for (const file of files) {
        const filePath = path.join(PENDING_DIR, file);
        const data = JSON.parse(fs.readFileSync(filePath, 'utf8'));

        // Data is an array of 1 object usually
        const appData = data[0];

        // Handle cases where structure might differ
        if (!appData || !appData.application_data) continue;

        let parsedJson = typeof appData.application_data === 'string'
            ? JSON.parse(appData.application_data)
            : appData.application_data;

        const rawText = parsedJson.raw_text_content || appData.resume_text_content || "";

        if (rawText) {
            process.stdout.write(`Processing ${file}... `);
            const mlResult = await runMLPrediction(rawText);

            if (mlResult) {
                console.log(`ML: ${mlResult.category} (${mlResult.ml_score})`);

                // Update JSON fields
                parsedJson.ml_category = mlResult.category;
                parsedJson.ml_score = mlResult.ml_score;

                // Save back to wrapper
                appData.application_data = JSON.stringify(parsedJson);

                const newAiAnalysis = {
                    ml_category: mlResult.category,
                    ml_score: mlResult.ml_score
                };
                appData.ai_analysis = newAiAnalysis;

                // 1. Update Local File
                fs.writeFileSync(filePath, JSON.stringify([appData], null, 2));

                // 2. Update Supabase
                await updateSupabase(appData.id, newAiAnalysis);

            } else {
                console.log("Failed to get prediction.");
            }
        } else {
            console.log(`Skipping - No raw text.`);
        }
    }
    console.log("Sync Complete.");
}

main();
