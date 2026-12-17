const $ = id => document.getElementById(id);
const backup = ['Tell me about yourself.', 'Describe a project you built. What was your part?',
  'Tell me about a hard bug or problem you solved.', 'How do you learn something new quickly?', 'Why should we hire you?'];
let questions = [], i = 0, scores = [], timer, seconds = 0, rec, listening = false;

async function post(url, body) {
  const r = await fetch(url, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
  if (!r.ok) throw new Error();
  return r.json();
}
function show() {
  stopMic(); clearInterval(timer); seconds = 0;
  $('count').textContent = `Question ${i + 1} of ${questions.length}`;
  $('question').textContent = questions[i];
  $('answer').value = ''; $('feedback').textContent = ''; $('next').hidden = true; $('submit').disabled = false;
  meters();
  timer = setInterval(() => { seconds++; $('time').textContent = `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`; }, 1000);
}
function meters() {
  const t = $('answer').value;
  $('words').textContent = t.trim() ? t.trim().split(/\s+/).length : 0;
  $('fillers').textContent = (t.match(/\b(um+|uh+|like|actually|basically|you know)\b/gi) || []).length;
  if (!seconds) $('time').textContent = '0:00';
}
function stopMic() { listening = false; rec?.stop(); $('mic').textContent = 'Speak answer'; $('orb').classList.remove('live'); }
function offline(a) {
  const n = a.split(/\s+/).length, example = /for example|project|i built|result/i.test(a);
  return { score: Math.min(10, 3 + Math.floor(n / 25) + (example ? 3 : 0)),
    good: n > 40 ? 'You gave enough detail to follow.' : 'You made a start.',
    improve: example ? 'End with the measurable result.' : 'Add a real example: situation, action, result.',
    sample: '' };
}
$('start').onclick = async () => {
  $('start').disabled = true; $('start').textContent = 'Preparing questions…';
  try { questions = (await post('/api/questions', { role: $('role').value, level: $('level').value })).questions; }
  catch { questions = backup; }
  $('setup').hidden = true; $('room').hidden = false; show();
};
$('answer').oninput = meters;
$('hear').onclick = () => { speechSynthesis.cancel(); speechSynthesis.speak(new SpeechSynthesisUtterance(questions[i])); };
$('mic').onclick = () => {
  if (listening) return stopMic();
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SR) return $('feedback').textContent = 'Voice input needs Chrome or Edge. Type your answer instead.';
  rec = new SR(); rec.continuous = true; rec.lang = 'en-IN';
  rec.onresult = e => { for (let k = e.resultIndex; k < e.results.length; k++) $('answer').value += e.results[k][0].transcript + ' '; meters(); };
  rec.onend = stopMic;
  rec.onerror = () => $('feedback').textContent = 'The mic stopped. Check its permission, or type your answer.';
  rec.start(); listening = true; $('mic').textContent = 'Stop speaking'; $('orb').classList.add('live');
};
$('submit').onclick = async () => {
  const answer = $('answer').value.trim(), n = i;
  if (!answer) return $('feedback').textContent = 'Speak or type an answer first.';
  stopMic(); clearInterval(timer); $('submit').disabled = true; $('feedback').textContent = 'Reviewing your answer…';
  let f, note = '';
  try { f = await post('/api/feedback', { question: questions[n], answer }); }
  catch { f = offline(answer); note = 'Practice-mode score, based on length and examples.'; }
  scores[n] = Number(f.score) || 0;
  $('feedback').replaceChildren(...[`${scores[n]} out of 10`, `What worked: ${f.good}`, `Improve: ${f.improve}`, f.sample && `Stronger answer: ${f.sample}`, note]
    .filter(Boolean).map(t => Object.assign(document.createElement('p'), { textContent: t })));
  $('next').textContent = n === questions.length - 1 ? 'See report' : 'Next question';
  $('next').hidden = false;
};
$('next').onclick = () => {
  if (++i < questions.length) return show();
  $('room').hidden = true; $('report').hidden = false;
  $('total').textContent = `You averaged ${(scores.reduce((a, b) => a + b, 0) / scores.length).toFixed(1)} out of 10`;
  $('summary').replaceChildren(...questions.map((q, k) => Object.assign(document.createElement('li'), { textContent: `${q} (${scores[k]}/10)` })));
};
