const express = require('express');
const router = express.Router();
const bcrypt = require('bcrypt');
const sqlite3 = require('sqlite3').verbose();
const db = new sqlite3.Database('./auth.db');
const jwt = require('jsonwebtoken');
const { authenticator } = require('otplib');
const { authenticateJWT, authorizeRole } = require('../middleware/authMiddleware');

router.post('/register', async (req, res) => {
  try {
    const { username, name, email, password, department, location, phoneNumber, jobTitle, bio } = req.body;

    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    const mfaSecret = authenticator.generateSecret();

    const sql = `INSERT INTO users (username, name, email, hashed_password, mfa_secret, department, location, phoneNumber, jobTitle, bio)
                 VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`;
    const values = [username, name, email, hashedPassword, mfaSecret, department, location, phoneNumber, jobTitle, bio];

    db.run(sql, values, function(err) {
      if (err) {
        if (err.message.includes('SQLITE_CONSTRAINT')) {
          return res.status(409).json({ message: "Username or email already exists." });
        }
        console.error(err);
        return res.status(500).json({ message: "Database error" });
      }
      console.log(`User ${username} inserted into the database with ID: ${this.lastID}`);
      console.log('MFA Code for Testing:', authenticator.generate(mfaSecret));
      res.status(201).json({
        message: `User ${username} created successfully!`,
        userId: this.lastID,
        mfaSecret: mfaSecret
      });
    });

  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Server error during registration." });
  }
});

router.post('/login', (req, res) => {
  const { username, password } = req.body;

  db.get(`SELECT * FROM users WHERE username = ?`, [username], async (err, user) => {
    if (err) {
      console.error(err);
      return res.status(500).json({ message: "Database error" });
    }

    if (!user) {
      return res.status(401).json({ message: "Invalid username or password" });
    }

    // Check for a locked account before proceeding with password check
    if (user.accountLockedUntil && new Date(user.accountLockedUntil) > new Date()) {
      return res.status(403).json({ message: "Account is locked. Please try again later." });
    }

    const isMatch = await bcrypt.compare(password, user.hashed_password);

    if (isMatch) {
      // Password is correct, now ask for MFA code
      // Reset failed login attempts on successful login
      db.run('UPDATE users SET failedLoginAttempts = 0, lastLogin = ? WHERE id = ?', [new Date().toISOString(), user.id]);
      return res.status(200).json({ message: "Password correct, please provide MFA code." });
    } else {
      // Increment failed login attempts
      const newAttempts = user.failedLoginAttempts + 1;
      const accountLockedUntil = (newAttempts >= 5) ? new Date(Date.now() + 15 * 60000).toISOString() : user.accountLockedUntil;

      db.run('UPDATE users SET failedLoginAttempts = ?, accountLockedUntil = ? WHERE id = ?', [newAttempts, accountLockedUntil, user.id]);
      res.status(401).json({ message: "Invalid username or password" });
    }
  });
});

router.post('/login/verify-mfa', (req, res) => {
  const { username, mfaCode } = req.body;

  db.get(`SELECT * FROM users WHERE username = ?`, [username], (err, user) => {
    if (err) {
      console.error(err);
      return res.status(500).json({ message: "Database error" });
    }

    if (!user) {
      return res.status(401).json({ message: "Invalid username or MFA code." });
    }

    const isValid = authenticator.verify({ token: mfaCode, secret: user.mfa_secret });

    if (isValid) {
      const payload = { id: user.id, role: user.role };
      const token = jwt.sign(payload, process.env.JWT_SECRET, { expiresIn: '1h' });
      res.status(200).json({ message: "Login successful", token: token });
    } else {
      res.status(401).json({ message: "Invalid username or MFA code." });
    }
  });
});

router.get('/exec-data', authenticateJWT, authorizeRole('Executive Management'), (req, res) => {
  res.json({ message: "You have access to highly sensitive executive data." });
});

router.patch('/users/:id/role', authenticateJWT, authorizeRole('Executive Management'), (req, res) => {
  const { id } = req.params;
  const { newRole } = req.body;

  if (!newRole) {
    return res.status(400).json({ message: "New role is required" });
  }

  db.run(`UPDATE users SET role = ? WHERE id = ?`, [newRole, id], function(err) {
    if (err) {
      console.error(err);
      return res.status(500).json({ message: "Database error" });
    }

    if (this.changes === 0) {
      return res.status(404).json({ message: "User not found" });
    }

    res.status(200).json({ message: `Role for user ${id} updated to ${newRole}` });
  });
});

router.get('/profile', authenticateJWT, (req, res) => {
  db.get('SELECT id, username, name, email, role, department, location, phoneNumber, jobTitle, bio, lastLogin, failedLoginAttempts, accountLockedUntil FROM users WHERE id = ?', [req.user.id], (err, user) => {
    if (err) {
      return res.status(500).json({ message: "Database error" });
    }
    if (!user) {
        return res.status(404).json({ message: "User not found." });
    }
    res.status(200).json(user);
  });
});

module.exports = router;