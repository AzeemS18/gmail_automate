const { authorize } = require('./auth');
const { listMessages, getMessage, getAttachments } = require('./gmailClient');
const { parseResume, extractText } = require('./parser');
const { saveResume, saveApplication, uploadResumeFile, getLastProcessedTimestamp, updateLastProcessedTimestamp } = require('./database');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const POLLING_INTERVAL_MS = 1000; // 1 second
const LOCAL_SYNC_FILE = 'last_sync.json';

function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

// Helper to get local timestamp if DB fails or for fallback
function getLocalTimestamp() {
  try {
    if (fs.existsSync(LOCAL_SYNC_FILE)) {
      const data = JSON.parse(fs.readFileSync(LOCAL_SYNC_FILE, 'utf8'));
      return data.last_processed_timestamp;
    }
  } catch (e) {
    console.error("Error reading local sync file:", e);
  }
  return null; // Default to null (process all or default date)
}

function saveLocalTimestamp(timestamp) {
  try {
    fs.writeFileSync(LOCAL_SYNC_FILE, JSON.stringify({ last_processed_timestamp: timestamp }));
  } catch (e) {
    console.error("Error saving local sync file:", e);
  }
}

async function checkEmails(auth) {
  try {
    // 1. Get Last Processed Time
    // Try Supabase first, then local
    let lastTimeStr = await getLastProcessedTimestamp();
    if (!lastTimeStr) {
      lastTimeStr = getLocalTimestamp();
    }

    if (!lastTimeStr) {
      console.log("No previous local timestamp found. Starting from the beginning (1970).");
      lastTimeStr = '1970-01-01T00:00:00.000Z';
    }

    const lastTime = new Date(lastTimeStr);
    const lastTimeSeconds = Math.floor(lastTime.getTime() / 1000);

    console.log(`Checking emails received after: ${lastTimeStr}`);

    // 2. Search for emails
    // RELAXED QUERY: check 'subject:resume'
    const queryBase = process.env.GMAIL_QUERY || 'subject:resume';
    let query = queryBase;

    // Only append 'after' filter if we are NOT doing a full sync (1970)
    // Gmail 'after:0' sometimes fails to return messages, so we omitting it fetches all
    if (lastTimeStr !== '1970-01-01T00:00:00.000Z') {
      query += ` after:${lastTimeSeconds}`;
    }

    console.log(`Executing Gmail Search with Query: "${query}"`);
    const messages = await listMessages(auth, query);

    console.log(`Checking for emails... Found ${messages.length} messages.`);

    if (messages.length === 0) {
      return;
    }

    let maxTimestamp = lastTime;

    for (const message of messages) {
      try {
        // 3. Get full message details
        const msgDetails = await getMessage(auth, message.id);
        const msgDate = new Date(msgDetails.date);

        if (msgDate > maxTimestamp) {
          maxTimestamp = msgDate;
        }

        if (msgDate <= lastTime) {
          console.log(`Skipping message ID ${message.id} (Date: ${msgDate.toISOString()}) as it is not newer than ${lastTime.toISOString()}`);
          continue;
        }

        const { subject, from } = msgDetails;
        console.log(`Processing message ID: ${message.id} from ${from} (${msgDate.toISOString()})`);

        // 4. Get attachments
        const attachments = await getAttachments(auth, message.id, msgDetails.payload);

        if (attachments.length === 0) {
          console.log(`   > No PDF/DOCX attachments found in this email.`);
          continue;
        }

        // Identify Job Role and Skills based on Subject
        let targetRole = "General";
        let targetSkills = [];

        const lowerSubject = subject.toLowerCase();

        if (lowerSubject.includes("senior software developer")) {
          targetRole = "Senior Software Developer";
          targetSkills = ["React", "Python", "Java", "JavaScript", "R", "SQL"];
        } else if (lowerSubject.includes("junior web developer")) {
          targetRole = "Junior Web Developer";
          targetSkills = ["React", "Node.js", "HTML", "CSS"];
        } else if (lowerSubject.includes("engineer") || lowerSubject.includes("developer")) {
          // Fallback for general Engineer/Developer if not caught by above specific roles
          targetRole = "Engineer / Developer";
          targetSkills = ["React", "TypeScript", "JavaScript", "HTML", "CSS", "MongoDB"];
        }

        for (const attachment of attachments) {
          // 5. Parse attachment
          const parsedData = await parseResume(attachment.buffer, attachment.mimeType, targetRole, targetSkills);

          if (!parsedData) {
            console.log(`   > Could not extract data from ${attachment.filename}`);
            continue;
          }

          // 5a. Upload File to Supabase Storage
          console.log(`Uploading ${attachment.filename}...`);
          const uploadResult = await uploadResumeFile(attachment.buffer, attachment.filename, attachment.mimeType);

          let fileUrl = "pending_upload";
          if (uploadResult.error) {
            console.error(`Failed to upload file ${attachment.filename}:`, uploadResult.error.message);
          } else {
            fileUrl = uploadResult.url;
            console.log(`File uploaded: ${fileUrl}`);
          }

          // 6. Construct EXACT JSON Format
          const finalId = crypto.randomUUID();
          const candidateId = null; // crypto.randomUUID(); // Set to null to bypass FK constraint
          const jobId = "8add5071-2597-4730-aaab-d0b8c92eb37c";

          const { ats_score, ...appDataOnly } = parsedData;

          const applicationRecord = {
            id: finalId,
            job_id: jobId,
            candidate_id: candidateId,
            resume_url: fileUrl,
            status: "new",
            applied_at: msgDate.toISOString().replace('T', ' ').replace('Z', '+00'),
            phone: appDataOnly.contactDetails?.mobile || "",
            linkedin_url: appDataOnly.contactDetails?.linkedin || "",
            portfolio_url: appDataOnly.contactDetails?.portfolio || "",
            application_data: JSON.stringify(appDataOnly),
            acknowledgment: true,
            ats_score: String(ats_score || "0"),
            skill_fit: parsedData.skill_fit_score || 0,
            ai_analysis: JSON.stringify({
              ml_category: parsedData.ml_category,
              ml_score: parsedData.ml_score
            })
          };

          // 7. Store to Supabase DB (applications table)
          const { error: dbError } = await saveApplication(applicationRecord);
          if (dbError) {
            console.error("Error saving to Supabase DB (applications):", dbError);
          } else {
            console.log("Saved to Supabase 'applications' table.");
          }

          // 7b. Store to Supabase DB (RESUMES table - requested by user)
          // 7b. Store to Supabase DB (RESUMES table - requested by user)
          const resumePayload = {
            id: crypto.randomUUID(), // Explicit ID
            email_subject: subject,
            sender_email: from,
            received_at: msgDate.toISOString().replace('T', ' ').replace('Z', '+00'), // Format match
            raw_text_content: parsedData.raw_text_content || "No raw text found",
            file_name: attachment.filename,
            file_url: fileUrl,
            ats_score: String(parsedData.ats_score || "0"),
            status: "new"
          };

          const { error: resumeError } = await saveResume(resumePayload);
          if (resumeError) {
            console.error("Error saving to Supabase DB (resumes):", resumeError);
          } else {
            console.log("Saved to Supabase 'resumes' table.");
          }

          // 8. Store to Local File
          const localData = [applicationRecord];

          const safeName = attachment.filename.replace(/[^a-z0-9]/gi, '_').toLowerCase();
          const jsonFileName = `${Date.now()}_${safeName}.json`;
          const pendingPath = path.join(__dirname, 'pending_review', jsonFileName);

          if (!fs.existsSync(path.join(__dirname, 'pending_review'))) {
            fs.mkdirSync(path.join(__dirname, 'pending_review'), { recursive: true });
          }

          fs.writeFileSync(pendingPath, JSON.stringify(localData, null, 2));
          console.log(`   > Saved local JSON to ${jsonFileName} (Local Only)`);
        }

      } catch (err) {
        console.error(`Failed to process message ${message.id}:`, err);
      }
    }

    // 9. Update Timestamp LOCALLY
    if (maxTimestamp > lastTime) {
      console.log(`Updating last processed timestamp to: ${maxTimestamp.toISOString()}`);
      await updateLastProcessedTimestamp(maxTimestamp.toISOString()); // Update Supabase too
      saveLocalTimestamp(maxTimestamp.toISOString());
    }

  } catch (err) {
    console.error('Error during email check:', err);
  }
}

async function main() {
  try {
    console.log('Starting Resume Transfer Tool (Timestamp Deduplication Mode)...');

    // 1. Authenticate with Gmail
    const auth = await authorize();
    console.log('Authenticated with Gmail.');

    console.log(`Service started. Checking emails every ${POLLING_INTERVAL_MS / 1000} seconds...`);

    // Check immediately on start
    await checkEmails(auth);

    // Then loop
    while (true) {
      await sleep(POLLING_INTERVAL_MS);
      await checkEmails(auth);
    }

  } catch (error) {
    console.error('Fatal error:', error);
  }
}

if (require.main === module) {
  main();
}

module.exports = { main };
