import 'dotenv/config';
import express from 'express';
import { sessions } from './db.js';

const app = express();
app.use(express.json({ limit: '50kb' }));
app.use(express.static('public'));
app.use('/api/sessions', sessions);
const { ANTHROPIC_API_KEY: key, MODEL = 'claude-sonnet-5-5', PORT = 3000 } = process.env;

async function ask(prompt) {
  const r = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'x-api-key': key, 'anthropic-version': '2023-06-01' },
    body: JSON.stringify({ model: MODEL, max_tokens: 4000, messages: [{ role: 'user', content: prompt }] })
  });
  if (!r.ok) throw new Error(`API ${r.status}`);
  const text = (await r.json()).content.map(b => b.text || '').join('');
  return JSON.parse(text.slice(text.indexOf('{'), text.lastIndexOf('}') + 1));
}

const route = fn => async (req, res) => {
  if (!key) return res.status(503).json({ error: 'No API key' });
  try { res.json(await ask(fn(req.body))); }
  catch (e) { console.error(e.message); res.status(502).json({ error: 'AI unavailable' }); }
};

app.post('/api/questions', route(b =>
  `Write 5 interview questions for a ${b.level} ${b.role} candidate, easiest first. Reply only with JSON: {"questions":["..."]}`));
app.post('/api/feedback', route(b =>
  `You are a kind, honest interview coach. Question: ${b.question}\nAnswer: ${b.answer}\nReply only with JSON: {"score":0-10,"good":"one sentence","improve":"one sentence","sample":"a stronger answer in under 80 words, without inventing facts about the candidate"}`));

app.listen(PORT, '127.0.0.1', () => console.log(`Open http://localhost:${PORT}`));
