const jwt = require("jsonwebtoken");
const pool = require("../config/db");

const protectedRoute = async (req, res, next) => {
  try {
    const token = req.cookies?.jwt;

    if (!token) {
      return res.status(401).json({ message: "Access Denied: No token provided" });
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    const [user] = await pool.execute(
      `SELECT id, username, email FROM users WHERE id = ?`,
      [decoded.userId]
    );
    const userData = user[0];

    if (!userData) {
      return res.status(404).json({ message: "User not found" });
    }

    req.user = userData;
    next();
  } catch (err) {
    console.error("Protected Route Error:", err.message);
    return res.status(403).json({ message: "Invalid or expired token" });
  }
};

module.exports = { protectedRoute };
