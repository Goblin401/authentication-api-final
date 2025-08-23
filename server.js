// This must be the very first line to load environment variables from the .env file.
require('dotenv').config();

const express = require('express');
const app = express();
const PORT = 3000;

// Import jsonwebtoken for token verification.
const jwt = require('jsonwebtoken');

// Define the JWT secret key. It's loaded from the .env file.
const JWT_SECRET = process.env.JWT_SECRET || 'your-very-secure-jwt-secret';

// This object defines the permissions for each user role.
const permissions = {
    consumer: [
        'data:read_public_usage',
        'account:read_self',
        'billing:read_self'
    ],
    staff: [
        'data:read_account_usage',
        'account:read_all',
        'billing:read_all',
        'support:write_ticket'
    ],
    executive_management: [
        'data:read_sensitive_analytics',
        'reporting:generate',
        'user:manage_roles',
        'data:read_account_usage',
        'account:read_all',
        'billing:read_all',
        'support:write_ticket'
    ]
};

// This middleware function authenticates the token and extracts the user data.
function authenticateJWT(req, res, next) {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];

    if (token == null) {
        return res.sendStatus(401); // Unauthorized
    }

    jwt.verify(token, JWT_SECRET, (err, user) => {
        if (err) {
            return res.sendStatus(403); // Forbidden
        }
        req.user = user;
        next();
    });
}

// This middleware function authorizes the user based on their role and required permission.
function authorizePermission(requiredPermission) {
    return (req, res, next) => {
        if (!req.user || !req.user.role) {
            return res.status(401).json({ message: "Authentication required" });
        }
        const user = req.user;
        const userPermissions = permissions[user.role] || [];
        if (userPermissions.includes(requiredPermission)) {
            next();
        } else {
            res.status(403).json({ message: "Access Denied" });
        }
    };
}

// Use built-in middleware for JSON body parsing
app.use(express.json());

// Import your existing authentication routes
const authRoutes = require('./routes/auth');
app.use('/auth', authRoutes);

// Now we define the new, protected routes using our middleware.
app.get('/sensitive-data', authenticateJWT, authorizePermission('data:read_sensitive_analytics'), (req, res) => {
    res.json({ message: "Welcome, Executive Management! Here is the sensitive data." });
});

app.get('/staff-data', authenticateJWT, authorizePermission('data:read_account_usage'), (req, res) => {
    res.json({ message: "Welcome, Staff! Here is your account-level data." });
});

// Original root route.
app.get('/', (req, res) => {
    res.send('Welcome to the authentication API!');
});

// Start the server
app.listen(PORT, () => {
    console.log(`Server is running on port ${PORT}`);
});
