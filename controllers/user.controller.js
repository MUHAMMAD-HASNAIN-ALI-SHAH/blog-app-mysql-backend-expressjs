const bcrypt = require("bcrypt");
const { generateToken } = require("../config/utils.js");
const pool = require("../config/db");
require("dotenv").config();

/* ================= REGISTER ================= */
const register = async (req, res) => {
  try {
    let { username, email, password } = req.body;

    if (!username || !email || !password) {
      return res.status(400).json({ message: "All fields are required" });
    }

    email = email.trim().toLowerCase();
    username = username.trim();

    const [existing] = await pool.execute(
      `SELECT id FROM users WHERE email = ? OR username = ?`,
      [email, username]
    );

    if (existing.length > 0) {
      return res.status(400).json({ message: "Email or username already exists" });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    await pool.execute(
      `INSERT INTO users (username, email, password) VALUES (?, ?, ?)`,
      [username, email, hashedPassword]
    );

    return res.status(201).json({ message: "Account registered successfully" });
  } catch (err) {
    console.error("Register Error:", err);
    return res.status(500).json({ message: "Internal Server Error" });
  }
};

/* ================= LOGIN ================= */
const login = async (req, res) => {
  try {
    let { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ message: "All fields are required" });
    }

    email = email.trim().toLowerCase();

    const [users] = await pool.execute(
      `SELECT id, username, email, password FROM users WHERE email = ?`,
      [email]
    );

    if (users.length === 0) {
      return res.status(400).json({ message: "Invalid email or password" });
    }

    const user = users[0];

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(400).json({ message: "Invalid email or password" });
    }

    generateToken(user.id, res);

    return res.status(200).json({
      message: "Login successful",
      user: {
        id: user.id,
        username: user.username,
        email: user.email,
      },
    });
  } catch (err) {
    console.error("Login Error:", err);
    return res.status(500).json({ message: "Internal Server Error" });
  }
};

/* ================= VERIFY ================= */
const verify = async (req, res) => {
  try {
    const user = req.user;

    return res.status(200).json({ user });
  } catch (err) {
    console.error("Verify Error:", err);
    return res.status(500).json({ message: "Internal Server Error" });
  }
};

/* ================= LOGOUT ================= */
const logout = async (req, res) => {
  try {
    console.log("Logout initiated");
    res.clearCookie("jwt", {
      httpOnly: true,
      secure: true,
      sameSite: "none",
    });

    return res.status(200).json({ message: "Logout successful" });
  } catch (err) {
    console.error("Logout Error:", err);
    return res.status(500).json({ message: "Internal Server Error" });
  }
};

module.exports = {
  register,
  login,
  verify,
  logout,
};
