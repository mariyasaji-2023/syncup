

require('dotenv').config();
const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const cors = require('cors');
const mongoose = require('mongoose');
const Redis = require('ioredis');

const feedRoutes = require('./routes/feedRoutes');

const app = express();
const server = http.createServer(app);

const FRONTEND_URL = process.env.FRONTEND_URL || 'http://localhost:3000';

const io = new Server(server, {
  cors: {
    origin: FRONTEND_URL,
    methods: ['GET', 'POST'],
  },
});

const redisConfig = process.env.REDIS_URL
  ? process.env.REDIS_URL
  : {
      host: process.env.REDIS_HOST || 'localhost',
      port: parseInt(process.env.REDIS_PORT) || 6379,
      lazyConnect: true,
      retryStrategy: (times) => {
        if (times >= 3) {
          console.warn('Redis unavailable — running without cache');
          return null;
        }
        return times * 500;
      },
      maxRetriesPerRequest: 0,
    };

const redis = new Redis(redisConfig);

redis.on('error', () => {});
redis.on('connect', () => console.log('Redis connected'));

app.set('redis', redis);
app.set('io', io);

app.use(cors({ origin: FRONTEND_URL }));
app.use(express.json());

app.use('/feed', feedRoutes);

app.get('/health', (_req, res) => res.json({ status: 'ok' }));

io.on('connection', (socket) => {
  console.log(`Client connected: ${socket.id} (total: ${io.engine.clientsCount})`);

  socket.on('disconnect', (reason) => {
    console.log(`Client disconnected: ${socket.id} (reason: ${reason})`);
  });
});

mongoose
  .connect(process.env.MONGO_URI || 'mongodb://localhost:27017/syncup')
  .then(() => {
    console.log('MongoDB connected');
    const PORT = parseInt(process.env.PORT) || 5000;
    server.listen(PORT, () => console.log(`Server running on http://localhost:${PORT}`));
  })
  .catch((err) => {
    console.error('MongoDB connection failed:', err.message);
    process.exit(1);
  });
