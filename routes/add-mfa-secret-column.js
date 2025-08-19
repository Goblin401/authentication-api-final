const sqlite3 = require('sqlite3').verbose();
const db = new sqlite3.Database('./auth.db');

db.serialize(() => {
  db.run("ALTER TABLE users ADD COLUMN mfa_secret TEXT", (err) => {
    if (err) {
      console.error("Error adding 'mfa_secret' column:", err.message);
    } else {
      console.log("Column 'mfa_secret' added to 'users' table.");
    }
  });
});

db.close();