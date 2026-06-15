const express = require('express');
const router = express.Router();
const db = require('../models/database');

// GET /api/settings - 获取所有设置
router.get('/', (req, res) => {
  const rows = db.prepare('SELECT * FROM settings').all();
  res.json(rows);
});

// GET /api/settings/:key - 获取单个设置
router.get('/:key', (req, res) => {
  const row = db.prepare('SELECT * FROM settings WHERE key = ?').get(req.params.key);
  if (!row) return res.status(404).json({ error: '设置项不存在' });
  res.json(row);
});

// PUT /api/settings/:key - 更新设置
router.put('/:key', (req, res) => {
  db.prepare(`INSERT INTO settings (key, value, updated_at) VALUES (?, ?, datetime('now'))
    ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = datetime('now')`)
    .run(req.params.key, req.body.value || '');
  res.json({ success: true });
});

// GET /api/settings/default-urls/list - 获取默认网址列表
router.get('/default-urls/list', (req, res) => {
  const row = db.prepare("SELECT value FROM settings WHERE key = 'default_urls'").get();
  res.json(row ? JSON.parse(row.value) : []);
});

// PUT /api/settings/default-urls - 保存完整网址列表
router.put('/default-urls', (req, res) => {
  const urls = req.body.urls || [];
  db.prepare(`INSERT INTO settings (key, value, updated_at) VALUES ('default_urls', ?, datetime('now'))
    ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = datetime('now')`)
    .run(JSON.stringify(urls));
  res.json({ success: true, count: urls.length });
});

// POST /api/settings/default-urls/add - 添加单个网址
router.post('/default-urls/add', (req, res) => {
  const row = db.prepare("SELECT value FROM settings WHERE key = 'default_urls'").get();
  const urls = row ? JSON.parse(row.value) : [];
  urls.push({ url: req.body.url || '', type: req.body.type || 'other', enabled: req.body.enabled !== false });
  db.prepare(`INSERT INTO settings (key, value, updated_at) VALUES ('default_urls', ?, datetime('now'))
    ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = datetime('now')`)
    .run(JSON.stringify(urls));
  res.json({ success: true, urls });
});

// DELETE /api/settings/default-urls/:index - 删除单个网址
router.delete('/default-urls/:index', (req, res) => {
  const row = db.prepare("SELECT value FROM settings WHERE key = 'default_urls'").get();
  const urls = row ? JSON.parse(row.value) : [];
  const idx = parseInt(req.params.index);
  if (idx >= 0 && idx < urls.length) urls.splice(idx, 1);
  db.prepare(`INSERT INTO settings (key, value, updated_at) VALUES ('default_urls', ?, datetime('now'))
    ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = datetime('now')`)
    .run(JSON.stringify(urls));
  res.json({ success: true, urls });
});

// DELETE /api/settings/default-urls - 清空全部
router.delete('/default-urls', (req, res) => {
  db.prepare(`INSERT INTO settings (key, value, updated_at) VALUES ('default_urls', ?, datetime('now'))
    ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = datetime('now')`)
    .run('[]');
  res.json({ success: true });
});

module.exports = router;
