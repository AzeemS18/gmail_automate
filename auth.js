const fs = require('fs').promises;
const path = require('path');
const process = require('process');
const { google } = require('googleapis');

// If modifying these scopes, delete token.json.
const SCOPES = ['https://www.googleapis.com/auth/gmail.readonly'];
// The file token.json stores the user's access and refresh tokens, and is
// created automatically when the authorization flow completes for the first
// time.
const TOKEN_PATH = path.join(process.cwd(), 'token.json');
const CREDENTIALS_PATH = path.join(process.cwd(), 'credentials.json');

/**
 * Reads previously authorized credentials from the save file.
 *
 * @return {Promise<OAuth2Client|null>}
 */
async function loadSavedCredentialsIfExist() {
    try {
        const content = await fs.readFile(TOKEN_PATH);
        const credentials = JSON.parse(content);
        return google.auth.fromJSON(credentials);
    } catch (err) {
        return null;
    }
}

/**
 * Serializes credentials to a file compatible with GoogleAUth.fromJSON.
 *
 * @param {OAuth2Client} client
 * @return {Promise<void>}
 */
async function saveCredentials(client) {
    const content = await fs.readFile(CREDENTIALS_PATH);
    const keys = JSON.parse(content);
    const key = keys.installed || keys.web;
    const payload = JSON.stringify({
        type: 'authorized_user',
        client_id: key.client_id,
        client_secret: key.client_secret,
        refresh_token: client.credentials.refresh_token,
    });
    await fs.writeFile(TOKEN_PATH, payload);
}

/**
 * Load or request or authorization to call APIs.
 *
 * @return {Promise<OAuth2Client>}
 */
async function authorize() {
    let client = await loadSavedCredentialsIfExist();
    if (client) {
        return client;
    }

    // Note: @google-cloud/local-auth makes this easier but standard googlapis also works.
    // We will use standard googleapis flow if local-auth is not preferred, but local-auth is easier for CLI.
    // Since we didn't install @google-cloud/local-auth explicitly in the list (my bad, I missed it in the install command),
    // I will check if I can use standard readline flow or if I should assume the one I used is fine.
    // Wait, I didn't install @google-cloud/local-auth. I installed `googleapis`.
    // I should use the standard manually implementation for maximum compatibility without extra deps or install it.
    // I'll stick to manual implementation using `readline` to be safe and dependent only on `googleapis`.

    client = await authenticate({
        scopes: SCOPES,
        keyfilePath: CREDENTIALS_PATH,
    });

    if (client.credentials) {
        await saveCredentials(client);
    }
    return client;
}

// Re-implementing authenticate manually since I missed installing @google-cloud/local-auth
// To avoid "module not found" error.

const { OAuth2Client } = require('google-auth-library');
const readline = require('readline');

async function authenticate({ scopes, keyfilePath }) {
    const content = await fs.readFile(keyfilePath);
    const keys = JSON.parse(content);
    const key = keys.installed || keys.web;

    const oAuth2Client = new google.auth.OAuth2(
        key.client_id,
        key.client_secret,
        key.redirect_uris[0]
    );

    const authUrl = oAuth2Client.generateAuthUrl({
        access_type: 'offline',
        scope: scopes,
    });

    console.log('Authorize this app by visiting this url:', authUrl);

    const rl = readline.createInterface({
        input: process.stdin,
        output: process.stdout,
    });

    return new Promise((resolve, reject) => {
        rl.question('Enter the code from that page here: ', async (code) => {
            rl.close();
            try {
                const { tokens } = await oAuth2Client.getToken(code);
                oAuth2Client.setCredentials(tokens);
                resolve(oAuth2Client);
            } catch (err) {
                reject(err);
            }
        });
    });
}

module.exports = {
    authorize,
};
