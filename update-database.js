const sqlite3 = require('sqlite3').verbose();
const db = new sqlite3.Database('./auth.db');

db.serialize(() => {
    const addColumns = [
        'ALTER TABLE users ADD COLUMN name TEXT',
        'ALTER TABLE users ADD COLUMN department TEXT',
        'ALTER TABLE users ADD COLUMN location TEXT',
        'ALTER TABLE users ADD COLUMN phoneNumber TEXT',
        'ALTER TABLE users ADD COLUMN jobTitle TEXT',
        'ALTER TABLE users ADD COLUMN bio TEXT',
        'ALTER TABLE users ADD COLUMN lastLogin TEXT',
        'ALTER TABLE users ADD COLUMN failedLoginAttempts INTEGER DEFAULT 0',
        'ALTER TABLE users ADD COLUMN accountLockedUntil TEXT'
    ];

    addColumns.forEach(sql => {
        db.run(sql, (err) => {
            if (err) {
                // Ignore "duplicate column" errors if the script is run more than once
                if (!err.message.includes("duplicate column")) {
                    console.error("Error adding column:", err.message);
                }
            } else {
                console.log(`Successfully executed: ${sql}`);
            }
        });
    });
});

db.close();