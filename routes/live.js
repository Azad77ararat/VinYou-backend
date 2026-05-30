const express = require('express');
const router = express.Router();
const db = require('../config/database');
const { v4: uuidv4 } = require('uuid');

// بدء بث مباشر
router.post('/start', async (req, res) => {
  try {
    const { host_id, title } = req.body;
    const stream_key = uuidv4();

    const [result] = await db.execute(
      'INSERT INTO lives (host_id, title, stream_key, status) VALUES (?, ?, ?, ?)',
      [host_id, title, stream_key, 'live']
    );

    res.json({ success: true, live_id: result.insertId, stream_key });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// إنهاء البث
router.post('/end', async (req, res) => {
  try {
    const { live_id } = req.body;

    await db.execute(
      'UPDATE lives SET status = ?, ended_at = NOW() WHERE id = ?',
      ['ended', live_id]
    );

    res.json({ success: true, message: 'انتهى البث' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// جلب البثوث المباشرة
router.get('/active', async (req, res) => {
  try {
    const [lives] = await db.execute(
      'SELECT l.*, u.username, u.avatar_url FROM lives l JOIN users u ON l.host_id = u.id WHERE l.status = ?',
      ['live']
    );
    res.json({ success: true, lives });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

module.exports = router;