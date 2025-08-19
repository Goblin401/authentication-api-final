const sqlite3 = require('sqlite3').verbose();
const db = new sqlite3.Database('./auth.db');

db.serialize(() => {
  db.run("ALTER TABLE users ADD COLUMN role TEXT DEFAULT 'Public Users'", (err) => {
    if (err) {
      console.error("Error adding 'role' column:", err.message);
    } else {
      console.log("Column 'role' added to 'users' table.");
    }
  });
});

db.close();