const express = require('express');
const { authMiddleware, todoValidator } = require('../middleware');
const router = express.Router();
const prisma = require('../prisma.js').default;

function toJSON(obj) {
  return JSON.parse(
    JSON.stringify(obj, (_, v) => (typeof v === 'bigint' ? v.toString() : v))
  );
}

router.post('/add', authMiddleware, todoValidator, async (req, res) => {
  const { id, title, description, Status, deadline } = req.body;
  const email = req.user;            // from authMiddleware

  // 1) Check for duplicate under this user
  const existing = await prisma.todo.findFirst({
    where: {
      id,
      user: { email }
    }
  });
  if (existing) {
    return res.status(409).json({ msg: 'Duplicate ID, enter different ID.' });
  }

  // 2) Create, converting deadline -> BigInt
  await prisma.todo.create({
    data: {
      id,
      title,
      description: description || '',
      status: !!Status,
      deadline: BigInt(deadline),
      user: { connect: { email } }
    }
  });

  res.sendStatus(200);
});

// Edit an existing todo
router.put('/edit', authMiddleware, async (req, res) => {
  const { id, title, description, Status, deadline } = req.body;
  const email = req.user;

  await prisma.todo.updateMany({
    where: { id, user: { email } },
    data: {
      title,
      description: description || '',
      status: !!Status,
      deadline: BigInt(deadline)
    }
  });

  res.sendStatus(200);
});

// Delete a todo
router.delete('/delete', authMiddleware, async (req, res) => {
  const { id } = req.body;
  const email = req.user;

  await prisma.todo.deleteMany({
    where: { id, user: { email } }
  });

  res.sendStatus(200);
});

// Mark todo done/undone
router.put('/done', authMiddleware, async (req, res) => {
  const id = req.headers.id;
  const status = req.headers.status === 'true';
  const email = req.user;

  await prisma.todo.updateMany({
    where: { id, user: { email } },
    data: { status }
  });

  res.sendStatus(200);
});

// Get all todos for the user
router.get('/todos', authMiddleware, async (req, res) => {
  const email = req.user;

  const todos = await prisma.todo.findMany({
    where: { user: { email } },
    select: {
      id: true,
      title: true,
      description: true,
      status: true,
      deadline: true
    }
  });

  res.json(toJSON(todos));
});

// Filter todos dynamically
router.post('/filter', authMiddleware, async (req, res) => {
  const email = req.user;
  const { Title = [], Description = [], Status = [], Deadline = [] } = req.body.filters;

  // Build a Prisma AND-list
  const andClauses = [];

  Title.forEach(term => {
    andClauses.push({ title: { contains: term, mode: 'insensitive' } });
  });
  Description.forEach(term => {
    andClauses.push({ description: { contains: term, mode: 'insensitive' } });
  });
  Status.forEach(val => {
    andClauses.push({ status: val.toLowerCase() === 'true' });
  });
  Deadline.forEach(range => {
    const [start, end] = range.split('~').map(s => BigInt(new Date(s.trim()).getTime()));
    andClauses.push({ deadline: { gte: start, lte: end } });
  });

  const todos = await prisma.todo.findMany({
    where: {
      user: { email },
      AND: andClauses
    }
  });

  res.json(toJSON(todos));
});

module.exports = router;