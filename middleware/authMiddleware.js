const jwt = require('jsonwebtoken');

// Middleware to authenticate JWT token
function authenticateJWT(req, res, next) {
  const authHeader = req.headers.authorization;

  if (authHeader) {
    const token = authHeader.split(' ')[1]; // Split "Bearer TOKEN" and get the token

    jwt.verify(token, process.env.JWT_SECRET, (err, user) => {
      if (err) {
        return res.status(403).json({ message: "Invalid Token" }); // Forbidden
      }
      req.user = user; // Set the user payload from the token
      next(); // Pass the request to the next middleware or route handler
    });
  } else {
    res.status(401).json({ message: "Access Denied, no token provided" }); // Unauthorized
  }
}

// Middleware to authorize a user's role based on the provided plan
function authorizeRole(requiredRole) {
  return function(req, res, next) {
    const userRole = req.user.role; // from JWT
    if (userRole === requiredRole || userRole === 'Executive Management') {
      return next();
    }
    return res.status(403).json({ message: "Access Denied" });
  };
}

module.exports = { authenticateJWT, authorizeRole };