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
    const { username, email, password } = req.body;
    
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    const mfaSecret = authenticator.generateSecret();

    db.run(
      `INSERT INTO users (username, email, hashed_password, mfa_secret) VALUES (?, ?, ?, ?)`,
      [username, email, hashedPassword, mfaSecret],
      function(err) {
        if (err) {
          if (err.message.includes('SQLITE_CONSTRAINT')) {
            return res.status(409).json({ message: "Username or email already exists." });
          }
          console.error(err);
          return res.status(500).json({ message: "Database error" });
        }
        console.log(`User ${username} inserted into the database with ID: ${this.lastID}`);
        // This is the temporary line for testing the MFA code
        console.log('MFA Code for Testing:', authenticator.generate(mfaSecret)); 
        res.status(201).json({
          message: `User ${username} created successfully!`,
          userId: this.lastID,
          mfaSecret: mfaSecret 
        });
      }
    );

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

    const isMatch = await bcrypt.compare(password, user.hashed_password);

    if (isMatch) {
      return res.status(200).json({ message: "Password correct, please provide MFA code." });
    } else {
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

module.exports = router;