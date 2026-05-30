require('dotenv').config();
const fs = require('fs');

const url = process.env.SUPABASE_URL;
const key = process.env.SUPABASE_KEY;

console.log(`URL: '${url}'`);
console.log(`Key length: ${key ? key.length : 0}`);

fs.writeFileSync('env_debug.log', `URL: '${url}'\nKey: '${key}'`);
