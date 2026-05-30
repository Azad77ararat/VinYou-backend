const express = require('express');
const router = express.Router();
const db = require('../config/database');
const multer = require('multer');
const path = require('path');

// إعداد رفع الفيديوهات
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, 'uploads/');
  },
  filename: (req, file, cb) => {
    cb(null, Date.now() + path.extname(file.originalname));
  }
});

const upload = multer({ storage });

// رفع فيديو جديد
router.post('/upload', upload.single('video'), async (req, res) => {
  try {
    const { user_id, caption } = req.body;
    const video_url = `/uploads/${req.file.filename}`;

    const [result] = await db.execute(
      'INSERT INTO videos (user_id, video_url, caption) VALUES (?, ?, ?)',
      [user_id, video_url, caption]
    );

    res.json({ success: true, message: 'تم رفع الفيديو!', video_id: result.insertId });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// جلب الفيديوهات للفيد الرئيسي
router.get('/feed', async (req, res) => {
  try {
    const [videos] = await db.execute(
      `SELECT v.*, u.username, u.avatar_url 
       FROM videos v 
       JOIN users u ON v.user_id = u.id 
       WHERE v.status = 'active' 
       ORDER BY v.created_at DESC 
       LIMIT 20`
    );
    res.json({ success: true, videos });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// إعجاب بفيديو
router.post('/like', async (req, res) => {
  try {
    const { user_id, video_id } = req.body;

    await db.execute(
      'INSERT IGNORE INTO likes (user_id, video_id) VALUES (?, ?)',
      [user_id, video_id]
    );

    await db.execute(
      'UPDATE videos SET likes_count = likes_count + 1 WHERE id = ?',
      [video_id]
    );

    res.json({ success: true, message: 'تم الإعجاب!' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

module.exports = router;