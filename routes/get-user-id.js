const sqlite3 = require('sqlite3').verbose();
const db = new sqlite3.Database('./auth.db');

db.get(`SELECT id FROM users WHERE username = 'testuser'`, (err, row) => {
  if (err) {
    return console.error(err.message);
  }
  console.log(`The ID for testuser is: ${row.id}`);
});

db.close();