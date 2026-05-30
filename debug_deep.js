require('dotenv').config();
const { authorize } = require('./auth');
const { google } = require('googleapis');

async function debugGmailDeep() {
    try {
        const auth = await authorize();
        console.log('Authenticated.');
        const gmail = google.gmail({ version: 'v1', auth });

        // 1. Check Profile
        const profile = await gmail.users.getProfile({ userId: 'me' });
        console.log('User Profile:', profile.data.emailAddress, '| Messages Total:', profile.data.messagesTotal);

        // 2. List ANY messages (max 5)
        console.log('\nListing any 5 messages...');
        const res = await gmail.users.messages.list({
            userId: 'me',
            maxResults: 5
        });

        const messages = res.data.messages;
        if (messages && messages.length > 0) {
            console.log(`Found ${messages.length} messages (showing 2):`);
            // Fetch snippet of first 2
            for (let i = 0; i < Math.min(2, messages.length); i++) {
                const msg = await gmail.users.messages.get({ userId: 'me', id: messages[i].id });
                const subject = msg.data.payload.headers.find(h => h.name === 'Subject')?.value;
                console.log(`- [${msg.data.internalDate}] ${subject}`);
            }
        } else {
            console.log('Inbox appears empty or no access to messages.');
        }

        // 3. Test specific query again
        const query = 'subject:resume has:attachment';
        console.log(`\nChecking specific query: '${query}'`);
        const resQ = await gmail.users.messages.list({
            userId: 'me',
            q: query
        });
        console.log(`Matches: ${resQ.data.resultSizeEstimate} (or ${resQ.data.messages?.length || 0})`);

    } catch (e) {
        console.error("Debug failed:", e);
    }
}

debugGmailDeep();
