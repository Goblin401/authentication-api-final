const sqlite3 = require('sqlite3').verbose();
const db = new sqlite3.Database('./auth.db');

const userIdToUpdate = 1; 
const newRole = 'Executive Management';

db.run(`UPDATE users SET role = ? WHERE id = ?`, [newRole, userIdToUpdate], function(err) {
  if (err) {
    return console.error(err.message);
  }
  console.log(`User ID ${userIdToUpdate} now has the role: ${newRole}. Changes: ${this.changes}`);
});

db.close();