const fs = require('fs');
const path = require('path');
const { saveResume } = require('./database');

const PENDING_DIR = path.join(__dirname, 'pending_review');
const ARCHIVE_DIR = path.join(__dirname, 'processed_archive');

async function main() {
    console.log('Starting upload of reviewed resumes...');

    if (!fs.existsSync(PENDING_DIR)) {
        console.log('No pending_review directory found.');
        return;
    }

    const files = fs.readdirSync(PENDING_DIR).filter(f => f.endsWith('.json'));

    if (files.length === 0) {
        console.log('No files to upload in pending_review.');
        return;
    }

    console.log(`Found ${files.length} files to process.`);

    for (const file of files) {
        const filePath = path.join(PENDING_DIR, file);
        console.log(`Processing ${file}...`);

        try {
            const content = fs.readFileSync(filePath, 'utf8');
            const data = JSON.parse(content);

            // Call database save
            const result = await saveResume(data);

            if (result.error) {
                console.error(`Failed to upload ${file}:`, result.error);
                // We keep the file in pending if it failed (unless it's a duplicate)
                if (result.error.code === '23505') { // Duplicate
                    console.warn('Duplicate entry detected. Moving to archive anyway.');
                    moveFile(file);
                }
            } else {
                console.log(`Successfully uploaded ${file}. Moving to archive.`);
                moveFile(file);
            }

        } catch (err) {
            console.error(`Error processing file ${file}:`, err.message);
        }
    }
}

function moveFile(filename) {
    const src = path.join(PENDING_DIR, filename);
    const dest = path.join(ARCHIVE_DIR, filename);

    // Ensure archive exists
    if (!fs.existsSync(ARCHIVE_DIR)) fs.mkdirSync(ARCHIVE_DIR);

    fs.renameSync(src, dest);
}

main();
