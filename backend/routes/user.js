const express = require('express');
const router = express.Router();
const jwt = require('jsonwebtoken');
const { validator } = require('../middleware');
const { JWT_SECRET_KEY } = require('../config.js');

const prisma = require('../prisma.js').default;

// Signup route
router.post('/signup', validator, async (req, res) => {
  const { name, username, password } = req.body;

  // Check for existing user by username or email
  const existing = await prisma.users.findFirst({
    where: {
      OR: [
        { username },
        { email: username }
      ]
    }
  });
  if (existing) {
    return res.status(409).json({ msg: 'User already exists!' });
  }

  // Create new user
  const user = await prisma.users.create({
    data: {
      email: username,
      password : password,
      username: name
    }
  });

  // Issue JWT token
  const token = jwt.sign({ username: user.email }, JWT_SECRET_KEY);
  res.status(200).json({ token });
});

// Login route
router.post('/login', async (req, res) => {
  const { username, password } = req.body;

  // Find user by username or email and password
  const user = await prisma.users.findFirst({
    where: {
      AND: [
        {
          OR: [
            { username },
            { email: username }
          ]
        },
        { password }
      ]
    }
  });

  if (!user) {
    return res.status(409).json({ msg: 'Incorrect username or password' });
  }

  // Issue JWT token
  const token = jwt.sign({ username: user.email }, JWT_SECRET_KEY);
  res.status(200).json({ token });
});

module.exports = router;