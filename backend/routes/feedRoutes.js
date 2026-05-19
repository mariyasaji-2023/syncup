const express = require('express');
const router = express.Router();
const Feed = require('../models/Feed');

const CACHE_KEY = 'feeds:all';
const CACHE_TTL = 60; // seconds

async function redisGet(redis, key) {
  try { return await redis.get(key); } catch { return null; }
}
async function redisSet(redis, key, ttl, value) {
  try { await redis.setex(key, ttl, value); } catch { }
}
async function redisDel(redis, key) {
  try { await redis.del(key); } catch { }
}

router.get('/', async (req, res) => {
  const redis = req.app.get('redis');

  try {
    const cached = await redisGet(redis, CACHE_KEY);
    if (cached) {
      return res.json({ source: 'cache', data: JSON.parse(cached) });
    }

    const feeds = await Feed.find().sort({ createdAt: -1 }).limit(50);
    await redisSet(redis, CACHE_KEY, CACHE_TTL, JSON.stringify(feeds));

    res.json({ source: 'db', data: feeds });
  } catch (err) {
    console.error('GET /feed error:', err.message);
    res.status(500).json({ error: 'Failed to fetch feeds' });
  }
});

router.post('/', async (req, res) => {
  const redis = req.app.get('redis');
  const io = req.app.get('io');
  const { title, content, author } = req.body;

  if (!title || !content) {
    return res.status(400).json({ error: 'Title and content are required' });
  }

  try {
    const feed = await Feed.create({ title, content, author: author || 'Admin' });

    await redisDel(redis, CACHE_KEY);
    io.emit('new_feed', feed);

    res.status(201).json({ message: 'Feed created', data: feed });
  } catch (err) {
    console.error('POST /feed error:', err.message);
    res.status(500).json({ error: 'Failed to create feed' });
  }
});

module.exports = router;
