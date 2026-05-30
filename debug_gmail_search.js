require('dotenv').config();
const { authorize } = require('./auth');
const { listMessages } = require('./gmailClient');

async function debugGmail() {
    try {
        const auth = await authorize();
        console.log('Authenticated.');

        const queries = [
            'subject:resume has:attachment',
            'has:attachment',
            'subject:resume'
        ];

        for (const q of queries) {
            // Test with NO date filter first
            const msgs = await listMessages(auth, q);
            console.log(`Query: "[${q}]" -> Found ${msgs.length} messages.`);

            // Test WITH date filter (after:0)
            const qDate = q + ' after:0';
            const msgsDate = await listMessages(auth, qDate);
            console.log(`Query: "[${qDate}]" -> Found ${msgsDate.length} messages.`);
        }

    } catch (e) {
        console.error("Debug Error:", e);
    }
}

debugGmail();
