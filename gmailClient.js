const { google } = require('googleapis');

/**
 * Lists the labels in the user's account.
 *
 * @param {google.auth.OAuth2} auth An authorized OAuth2 client.
 * @param {string} query Gmail search query
 */
async function listMessages(auth, query) {
    const gmail = google.gmail({ version: 'v1', auth });
    const res = await gmail.users.messages.list({
        userId: 'me',
        q: query,
        maxResults: 10 // Limit to 10 for testing
    });

    const messages = res.data.messages;
    if (!messages || messages.length === 0) {
        return [];
    }
    return messages;
}

/**
 * Get message details.
 *
 * @param {google.auth.OAuth2} auth An authorized OAuth2 client.
 * @param {string} messageId
 */
async function getMessage(auth, messageId) {
    const gmail = google.gmail({ version: 'v1', auth });
    const res = await gmail.users.messages.get({
        userId: 'me',
        id: messageId,
    });

    const snippet = res.data.snippet;
    const payload = res.data.payload;
    const headers = payload.headers;

    const subject = headers.find(h => h.name === 'Subject')?.value || '(No Subject)';
    const from = headers.find(h => h.name === 'From')?.value || '(Unknown)';
    const date = headers.find(h => h.name === 'Date')?.value;

    return {
        id: messageId,
        snippet,
        subject,
        from,
        date,
        payload // Contains parts (attachments)
    };
}

/**
 * Get attachments from a message.
 * @param {*} auth 
 * @param {*} messageId 
 * @param {*} payload 
 */
async function getAttachments(auth, messageId, payload) {
    const gmail = google.gmail({ version: 'v1', auth });
    let attachments = [];
    const parts = payload.parts;

    if (!parts) return [];

    // Helper to traverse parts (sometimes they are nested)
    function findParts(parts) {
        let found = [];
        for (const part of parts) {
            if (part.filename && part.body && part.body.attachmentId) {
                found.push(part);
            }
            if (part.parts) {
                found = found.concat(findParts(part.parts));
            }
        }
        return found;
    }

    const attachmentParts = findParts(parts);

    for (const part of attachmentParts) {
        try {
            // Filter for PDF and DOCX
            const isPdf = part.mimeType === 'application/pdf' || part.filename.toLowerCase().endsWith('.pdf');
            const isDocx = part.mimeType === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' || part.filename.toLowerCase().endsWith('.docx');

            if (isPdf || isDocx) {
                const attachRes = await gmail.users.messages.attachments.get({
                    userId: 'me',
                    messageId: messageId,
                    id: part.body.attachmentId
                });

                const data = attachRes.data.data;
                const buffer = Buffer.from(data, 'base64');

                attachments.push({
                    filename: part.filename,
                    mimeType: part.mimeType,
                    buffer: buffer
                });
            }
        } catch (e) {
            console.error(`Error fetching attachment ${part.filename}:`, e.message);
        }
    }

    return attachments;
}

module.exports = {
    listMessages,
    getMessage,
    getAttachments
};
