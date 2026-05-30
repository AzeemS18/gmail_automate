# How to Get a Working Gemini API Key

The "Not Found" error usually happens if you are using a standard Google Cloud API Key without enabling the specific "Generative Language API" service, or if you are using a project that doesn't have access to Gemini.

The **easiest** way to fix this is to get a fresh key from **Google AI Studio**.

## Option 1: The Easy Way (Google AI Studio) -> RECOMMENDED

1.  Go to [Google AI Studio](https://aistudio.google.com/app/apikey).
2.  Sign in with your Google Account.
3.  Click the blue **"Create API key"** button.
4.  Choose **"Create API key in new project"** (this is safest).
5.  Copy the new key string (it starts with `AIza...`).
6.  Open your `.env` file in VS Code.
7.  Replace the old `GEMINI_API_KEY` with this new one.
8.  Save the file.

## Option 2: The Hard Way (Google Cloud Console)

If you want to keep your current key, you must enable the API:

1.  Go to the [Google Cloud Console](https://console.cloud.google.com/).
2.  Select the project where your API key was created.
3.  In the search bar at the top, type **"Generative Language API"**.
4.  Click on "Generative Language API" (Marketplace).
5.  Click **ENABLE**.
6.  Wait a few minutes for it to propagate.

## Testing
Once you have the new key:
1.  Run `node test_parsing.js` in your terminal.
2.  If it prints a JSON object with "Jane Doe", then it works!
