const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const cors = require('cors');
const path = require('path');
require('dotenv').config();

const authRoutes = require('./routes/auth');
const taskRoutes = require('./routes/tasks');

const app = express();
const server = http.createServer(app);

// Enable Socket.io with open CORS for dev & production
const io = new Server(server, {
  cors: {
    origin: '*',
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE']
  }
});

// Middleware
app.use(cors());
app.use(express.json());

// Attach io to app so routes can broadcast events
app.set('io', io);

// Socket.io connection handling
io.on('connection', (socket) => {
  console.log(`⚡ Client connected to Socket.io: ${socket.id}`);

  socket.on('join_room', (room) => {
    socket.join(room);
  });

  socket.on('disconnect', () => {
    console.log(`🔌 Client disconnected: ${socket.id}`);
  });
});

// API Routes
app.use('/api/auth', authRoutes);
app.use('/api/tasks', taskRoutes);

// Health check endpoint
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// Serve frontend build static files in production if dist exists
const clientDist = path.join(__dirname, '../client/dist');
app.use(express.static(clientDist));

app.use((req, res, next) => {
  if (req.url.startsWith('/api')) return next();
  const indexHtmlPath = path.join(clientDist, 'index.html');
  res.sendFile(indexHtmlPath, (err) => {
    if (err) {
      res.status(200).send('Task Management Server API is running on Port 5000. Start Vite dev server for client interface.');
    }
  });
});

const PORT = process.env.PORT || 5000;

server.listen(PORT, () => {
  console.log(`🚀 TaskFlow Full-Stack Server running on http://localhost:${PORT}`);
});
