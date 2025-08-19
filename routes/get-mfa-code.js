const sqlite3 = require('sqlite3').verbose();
const { authenticator } = require('otplib');
const db = new sqlite3.Database('./auth.db');

db.get(`SELECT mfa_secret FROM users WHERE username = 'mfauser5'`, (err, row) => {
    if (err) {
        return console.error(err.message);
    }
    if (row && row.mfa_secret) {
        const mfaCode = authenticator.generate(row.mfa_secret);
        console.log("Your current MFA code is:", mfaCode);
    } else {
        console.log("User not found or no MFA secret.");
    }
});

db.close();