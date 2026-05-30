# Gmail Resume Automation with Manual Review

## Setup
1.  **Dependencies**: Run `npm install` to install required packages.
2.  **Environment Variables**: Ensure your `.env` file has:
    - `GMAIL_QUERY` (e.g. "subject:resume has:attachment")
    - `SUPABASE_URL`
    - `SUPABASE_KEY`
    - `GEMINI_API_KEY`
3.  **Database**: Run the SQL commands in `update_schema.sql` in your Supabase SQL Editor.
4.  **Gmail Auth**: Ensure `credentials.json` and `token.json` are present.

## How to Run

### 1. Fetch & Parse Emails
Run the automation to check for emails and parse resumes:
```bash
npm start
```
-   This checks for new emails.
-   It uses Gemini AI to extract Name, Education, Skills, and ATS Score.
-   **It does NOT save to the database yet.**
-   It saves a `.json` file for each resume in the `pending_review/` folder.

### 2. Review Data
1.  Open the `pending_review/` folder.
2.  Open the JSON files.
3.  Check the `resume_text_content` object. You can edit the "name", "skills", "ats_score", etc., if the AI made a mistake.
4.  Save the file.

### 3. Upload to Database
Once you are happy with the files in `pending_review/`, run:
```bash
npm run upload
```
-   This reads all files in `pending_review/`.
-   Uploads them to Supabase.
-   Moves the uploaded files to `processed_archive/`.

## Troubleshooting
-   **Duplicates**: If a resume was already processed (same sender/filename/subject), `npm start` skips it. Use `processed_archive` to see what has been done.
-   **AI Errors**: If Gemini fails, the raw text is saved, and fields like `ats_score` will be missing. You can manually add them in the JSON file before uploading.
