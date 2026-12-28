import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { createClient } from '@libsql/client';
import { randomBytes } from 'crypto';

dotenv.config();

const app = express();
app.use(cors());
app.use(express.json({ limit: '512kb' }));

const url = process.env.TURSO_URL;
const authToken = process.env.TURSO_TOKEN;
if (!url || !authToken) throw new Error('TURSO_URL and TURSO_TOKEN must be configured');

const db = createClient({ url, authToken });
const ready = db.execute(`CREATE TABLE IF NOT EXISTS trips (
  id TEXT PRIMARY KEY,
  data TEXT NOT NULL,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
)`);

app.get('/api/health', (_req, res) => {
  res.set('Cache-Control', 'no-store').json({ ok: true });
});

app.post('/api/trips', async (req, res) => {
  try {
    await ready;
    if (!req.body || typeof req.body !== 'object' || Array.isArray(req.body)) {
      res.status(400).json({ error: 'Invalid trip data' });
      return;
    }
    const id = randomBytes(24).toString('hex');
    await db.execute({ sql: 'INSERT INTO trips (id, data) VALUES (?, ?)', args: [id, JSON.stringify(req.body)] });
    res.status(201).json({ id });
  } catch (error) {
    console.error('Failed to create trip:', error);
    res.status(500).json({ error: 'Could not create trip' });
  }
});

app.get('/api/trips', async (_req, res) => {
  try {
    await ready;
    const result = await db.execute('SELECT id, data FROM trips ORDER BY updated_at DESC');
    const trips = result.rows.map(row => {
      const data = JSON.parse(row.data as string) as { name?: string; destination?: string; start?: string; end?: string };
      return { id: row.id, name: data.name || 'הטיול שלנו', destination: data.destination || '', start: data.start || '', end: data.end || '' };
    });
    res.set('Cache-Control', 'no-store').json(trips);
  } catch (error) {
    console.error('Failed to list trips:', error);
    res.status(500).json({ error: 'Could not list trips' });
  }
});

app.get('/api/trips/:id', async (req, res) => {
  try {
    await ready;
    const result = await db.execute({ sql: 'SELECT data FROM trips WHERE id = ?', args: [req.params.id] });
    if (!result.rows.length) {
      res.status(404).json({ error: 'Trip not found' });
      return;
    }
    res.json(JSON.parse(result.rows[0].data as string));
  } catch (error) {
    console.error('Failed to load trip:', error);
    res.status(500).json({ error: 'Could not load trip' });
  }
});

app.put('/api/trips/:id', async (req, res) => {
  try {
    await ready;
    const { data, previous } = req.body || {};
    if (!data || typeof data !== 'object' || Array.isArray(data) || !previous || typeof previous !== 'object' || Array.isArray(previous)) {
      res.status(400).json({ error: 'Invalid trip data' });
      return;
    }
    const result = await db.execute({
      sql: 'UPDATE trips SET data = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ? AND data = ?',
      args: [JSON.stringify(data), req.params.id, JSON.stringify(previous)],
    });
    if (!result.rowsAffected) {
      res.status(409).json({ error: 'Trip changed or no longer exists' });
      return;
    }
    res.json({ ok: true });
  } catch (error) {
    console.error('Failed to save trip:', error);
    res.status(500).json({ error: 'Could not save trip' });
  }
});

const port = process.env.PORT || 5000;
ready.then(() => app.listen(port, () => console.log(`Server is running on port ${port}`)))
  .catch((error) => { console.error('Database initialization failed:', error); process.exit(1); });
