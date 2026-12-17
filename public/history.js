// Uses role, questions and scores from app.js.
const box = document.createElement('div');
box.className = 'card';
box.hidden = true;
document.getElementById('setup').append(box);

fetch('/api/sessions').then(r => r.json()).then(rows => {
  if (!rows.length) return;
  box.replaceChildren(...['Recent interviews', ...rows.map(s => `${s.role}: ${s.average.toFixed(1)}/10 · ${new Date(s.created + 'Z').toLocaleDateString()}`)]
    .map(t => Object.assign(document.createElement('p'), { textContent: t })));
  box.hidden = false;
}).catch(() => {});

const report = document.getElementById('report');
new MutationObserver(async (_, observer) => {
  if (report.hidden) return;
  observer.disconnect();
  const average = scores.reduce((a, b) => a + b, 0) / scores.length;
  const details = questions.map((question, k) => ({ question, score: scores[k] }));
  const ok = await fetch('/api/sessions', { method: 'POST', headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ role, average, details }) }).then(r => r.ok).catch(() => false);
  report.prepend(Object.assign(document.createElement('p'), { textContent: ok ? 'Saved to your history.' : 'Could not save this interview.' }));
}).observe(report, { attributes: true });
