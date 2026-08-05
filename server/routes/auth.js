const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const db = require('../database');
const { authMiddleware, JWT_SECRET } = require('../middleware/authMiddleware');

// User Registration
router.post('/register', async (req, res) => {
  try {
    const { username, email, password, avatar_url } = req.body;

    if (!username || !email || !password) {
      return res.status(400).json({ error: 'Username, email, and password are required.' });
    }

    // Check if email or username exists
    const existingUser = db.prepare('SELECT * FROM users WHERE email = ? OR username = ?').get(email, username);
    if (existingUser) {
      return res.status(400).json({ error: 'User with this email or username already exists.' });
    }

    const salt = await bcrypt.genSalt(10);
    const password_hash = await bcrypt.hash(password, salt);

    const defaultAvatar = avatar_url || `https://api.dicebear.com/7.x/bottts/svg?seed=${encodeURIComponent(username)}`;

    const stmt = db.prepare(`
      INSERT INTO users (username, email, password_hash, avatar_url)
      VALUES (?, ?, ?, ?)
    `);
    const info = stmt.run(username, email, password_hash, defaultAvatar);

    const user = {
      id: info.lastInsertRowid,
      username,
      email,
      avatar_url: defaultAvatar
    };

    const token = jwt.sign({ id: user.id, username: user.username, email: user.email }, JWT_SECRET, { expiresIn: '7d' });

    res.status(201).json({
      message: 'Registration successful',
      token,
      user
    });
  } catch (err) {
    console.error('Registration error:', err);
    res.status(500).json({ error: 'Internal server error during registration.' });
  }
});

// User Login
router.post('/login', async (req, res) => {
  try {
    const { login, password } = req.body; // login can be email or username

    if (!login || !password) {
      return res.status(400).json({ error: 'Username/Email and password are required.' });
    }

    const user = db.prepare('SELECT * FROM users WHERE email = ? OR username = ?').get(login, login);
    if (!user) {
      return res.status(401).json({ error: 'Invalid credentials.' });
    }

    const isMatch = await bcrypt.compare(password, user.password_hash);
    if (!isMatch) {
      return res.status(401).json({ error: 'Invalid credentials.' });
    }

    const userData = {
      id: user.id,
      username: user.username,
      email: user.email,
      avatar_url: user.avatar_url
    };

    const token = jwt.sign({ id: user.id, username: user.username, email: user.email }, JWT_SECRET, { expiresIn: '7d' });

    res.json({
      message: 'Login successful',
      token,
      user: userData
    });
  } catch (err) {
    console.error('Login error:', err);
    res.status(500).json({ error: 'Internal server error during login.' });
  }
});

// Quick Demo Login (for instant app testing)
router.post('/demo', async (req, res) => {
  try {
    let demoUser = db.prepare('SELECT * FROM users WHERE email = ?').get('demo@taskflow.dev');
    
    if (!demoUser) {
      const salt = await bcrypt.genSalt(10);
      const password_hash = await bcrypt.hash('demopass123', salt);
      const avatar_url = 'https://api.dicebear.com/7.x/bottts/svg?seed=DemoUser';

      const info = db.prepare(`
        INSERT INTO users (username, email, password_hash, avatar_url)
        VALUES (?, ?, ?, ?)
      `).run('DemoUser', 'demo@taskflow.dev', password_hash, avatar_url);

      demoUser = {
        id: info.lastInsertRowid,
        username: 'DemoUser',
        email: 'demo@taskflow.dev',
        avatar_url
      };
    }

    const userData = {
      id: demoUser.id,
      username: demoUser.username,
      email: demoUser.email,
      avatar_url: demoUser.avatar_url
    };

    const token = jwt.sign({ id: demoUser.id, username: demoUser.username, email: demoUser.email }, JWT_SECRET, { expiresIn: '7d' });

    res.json({
      message: 'Demo login successful',
      token,
      user: userData
    });
  } catch (err) {
    console.error('Demo auth error:', err);
    res.status(500).json({ error: 'Failed to authenticate demo user.' });
  }
});

// Get Current User Profile
router.get('/me', authMiddleware, (req, res) => {
  try {
    const user = db.prepare('SELECT id, username, email, avatar_url, created_at FROM users WHERE id = ?').get(req.user.id);
    if (!user) {
      return res.status(404).json({ error: 'User not found.' });
    }
    res.json({ user });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch user profile.' });
  }
});

module.exports = router;
