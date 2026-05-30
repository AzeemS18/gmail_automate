require('dotenv').config();
const { createClient } = require('@supabase/supabase-js');
const crypto = require('crypto');

const supabaseUrl = process.env.SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_KEY;

console.log("DEBUG: Supabase URL length:", supabaseUrl ? supabaseUrl.length : "MISSING");
console.log("DEBUG: Supabase Key length:", supabaseKey ? supabaseKey.length : "MISSING");

let supabase;

if (supabaseUrl && supabaseKey) {
    supabase = createClient(supabaseUrl, supabaseKey);
} else {
    console.warn('Supabase credentials not found. DB operations will be skipped.');
}

async function saveResume(data) {
    if (!supabase) {
        return { error: 'Supabase client not initialized' };
    }

    // Prepare payload strictly matching user request
    const payload = {
        id: data.id || crypto.randomUUID(), // User wants 'id'
        created_at: new Date().toISOString(), // User wants 'created_at'
        email_subject: data.email_subject,
        sender_email: data.sender_email,
        received_at: data.received_at,
        resume_text_content: data.raw_text_content, // User showed raw text here
        file_name: data.file_name,
        file_url: data.file_url,
        ats_score: data.ats_score || "0",
        status: data.status || "new",
        ai_analysis: null, // explicitly null
        matched_skills: [], // explicitly empty
        attachment_path: null,
        owner_id: null,
        interview_date: null,
        email_body: null
    };

    // Insert into 'resumes' table
    const { data: insertedData, error } = await supabase
        .from('resumes')
        .insert([payload])
        .select();

    return { data: insertedData, error };
}

async function checkResumeExists(senderEmail, fileName, subject) {
    if (!supabase) return false;

    const { data, error } = await supabase
        .from('resumes')
        .select('id')
        .eq('sender_email', senderEmail)
        .eq('file_name', fileName)
        .eq('email_subject', subject)
        .limit(1);

    if (error) {
        console.error('Error checking existence:', error);
        return false;
    }

    return data.length > 0;
}

async function uploadResumeFile(buffer, fileName, mimeType) {
    if (!supabase) {
        return { error: 'Supabase client not initialized' };
    }

    // Generate a unique path: timestamp_filename
    const timestamp = Date.now();
    const filePath = `${timestamp}_${fileName.replace(/\s+/g, '_')}`;

    console.log(`Uploading file to path: ${filePath}`);

    // Ensure bucket exists (best effort)
    const { data: buckets } = await supabase.storage.listBuckets();
    const bucketExists = buckets && buckets.find(b => b.name === 'resumes');

    if (!bucketExists) {
        console.log("Bucket 'resumes' not found. Attempting to create...");
        const { error: createError } = await supabase.storage.createBucket('resumes', {
            public: true
        });
        if (createError) {
            console.error("Failed to create bucket:", createError.message);
        } else {
            console.log("Bucket 'resumes' created.");
        }
    }

    const { data, error } = await supabase.storage
        .from('resumes') // Ensure this bucket exists
        .upload(filePath, buffer, {
            contentType: mimeType,
            upsert: false
        });

    if (error) {
        console.error('Supabase upload error:', error);
        return { error };
    }

    // Get public URL (if bucket is public) or created path
    const { data: publicUrlData } = supabase.storage
        .from('resumes')
        .getPublicUrl(filePath);

    return { url: publicUrlData.publicUrl, path: filePath, error: null };
}


async function saveApplication(data) {
    if (!supabase) {
        return { error: 'Supabase client not initialized' };
    }

    const { data: insertedData, error } = await supabase
        .from('applications')
        .insert([data])
        .select();

    return { data: insertedData, error };
}

async function getLastProcessedTimestamp() {
    if (!supabase) return null;

    const { data, error } = await supabase
        .from('system_settings')
        .select('value')
        .eq('key', 'last_processed_timestamp')
        .single();

    if (error && error.code !== 'PGRST116') { // PGRST116 is "Row not found"
        console.error('Error fetching timestamp:', error);
        return null;
    }

    return data ? data.value : null;
}

async function updateLastProcessedTimestamp(timestamp) {
    if (!supabase) return { error: 'Supabase client not initialized' };

    const { data, error } = await supabase
        .from('system_settings')
        .upsert({ key: 'last_processed_timestamp', value: timestamp });

    return { data, error };
}

module.exports = { saveResume, uploadResumeFile, checkResumeExists, saveApplication, getLastProcessedTimestamp, updateLastProcessedTimestamp };

