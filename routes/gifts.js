const express = require('express');
const router = express.Router();
const db = require('../config/database');

// جلب كل أنواع الهدايا
router.get('/types', async (req, res) => {
  try {
    const [gifts] = await db.execute('SELECT * FROM gift_types WHERE is_active = 1');
    res.json({ success: true, gifts });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// إرسال هدية في اللايف
router.post('/send', async (req, res) => {
  try {
    const { sender_id, receiver_id, gift_type_id, live_id, quantity } = req.body;

    // جلب معلومات الهدية
    const [gifts] = await db.execute('SELECT * FROM gift_types WHERE id = ?', [gift_type_id]);
    const gift = gifts[0];

    const coins_spent = gift.coins_cost * quantity;
    const usd_total = gift.usd_value * quantity;
    const creator_earned = usd_total * 0.70;
    const app_earned = usd_total * 0.30;

    // خصم الكوينز من المرسل
    await db.execute('UPDATE users SET coins_balance = coins_balance - ? WHERE id = ?', [coins_spent, sender_id]);

    // إضافة الدايموندز للمستلم (70%)
    await db.execute('UPDATE users SET diamonds_balance = diamonds_balance + ? WHERE id = ?', [creator_earned, receiver_id]);

    // تسجيل العملية
    await db.execute(
      'INSERT INTO gift_transactions (sender_id, receiver_id, gift_type_id, live_id, quantity, coins_spent, usd_total, creator_earned, app_earned) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
      [sender_id, receiver_id, gift_type_id, live_id, quantity, coins_spent, usd_total, creator_earned, app_earned]
    );

    res.json({ success: true, message: 'تم إرسال الهدية!', creator_earned, app_earned });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

module.exports = router;