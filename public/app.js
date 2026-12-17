const $ = id => document.getElementById(id);
const practice = role => [`Tell me about yourself and why you want to work as a ${role}.`,
  `Which skills matter most for a ${role}, and how strong are you in them?`,
  `Describe a project that prepared you to be a ${role}. What was your part?`,
  'Tell me about a hard problem you solved.', `Why should we hire you as a ${role}?`];
let questions = [], i = 0, scores = [], timer, seconds = 0, rec = null, role = '';
const clock = () => $('time').textContent = `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
const say = text => $('feedback').textContent = text;

async function post(url, body) {
  const r = await fetch(url, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
  if (!r.ok) throw new Error();
  return r.json();
}
function meters() {
  const t = $('answer').value.trim();
  $('words').textContent = t ? t.split(/\s+/).length : 0;
  $('fillers').textContent = (t.match(/\b(um+|uh+|actually|basically|you know)\b/gi) || []).length;
}
function stopMic() {
  if (rec) { rec.onresult = rec.onend = rec.onerror = null; rec.abort(); rec = null; }
  $('mic').textContent = '🎙️ Tap to speak'; $('mic').classList.remove('live');
}
// One phrase per session avoids the repeated-text problem in Android Chrome.
function listen() {
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SR) return say('Voice input is not available in this browser. Type your answer instead.');
  rec = new SR(); rec.lang = 'en-IN';
  rec.onresult = e => { $('answer').value = `${$('answer').value} ${e.results[0][0].transcript}`.trim(); meters(); };
  rec.onerror = e => { if (e.error !== 'no-speech') { stopMic(); say('Mic blocked or unavailable. Allow the microphone in Chrome, or type.'); } };
  rec.onend = () => { if (rec) listen(); };
  rec.start(); $('mic').textContent = '⏹ Listening… tap to stop'; $('mic').classList.add('live');
}
function show() {
  stopMic(); speechSynthesis?.cancel(); clearInterval(timer); seconds = 0; clock();
  $('count').textContent = `Question ${i + 1} of ${questions.length}`;
  $('bar').max = questions.length; $('bar').value = i + 1;
  $('question').textContent = questions[i];
  $('answer').value = ''; say(''); meters();
  $('next').hidden = true; $('submit').hidden = false; $('submit').disabled = false;
  timer = setInterval(() => { seconds++; clock(); }, 1000);
  scrollTo(0, 0);
}
$('start').onclick = async () => {
  role = $('role').value.trim() || 'developer';
  $('start').disabled = true; $('start').textContent = 'Preparing…';
  const level = document.querySelector('[name=level]:checked').value;
  try { questions = (await post('/api/questions', { role, level })).questions; }
  catch { questions = practice(role); }
  $('setup').hidden = true; $('room').hidden = false; show();
};
$('answer').oninput = meters;
$('hear').onclick = () => { stopMic(); speechSynthesis.cancel(); speechSynthesis.speak(new SpeechSynthesisUtterance(questions[i])); };
$('mic').onclick = () => rec ? stopMic() : listen();
function offline(a) {
  const n = a.split(/\s+/).length, ex = /for example|project|built|result/i.test(a);
  return { score: Math.min(10, 2 + Math.floor(n / 20) + (ex ? 3 : 0)),
    good: n > 40 ? 'You gave good detail.' : 'You made a start.',
    improve: n < 40 ? 'Say more: aim for at least 40 words.' : ex ? 'End with a measurable result.' : 'Add a real example.' };
}
$('submit').onclick = async () => {
  const answer = $('answer').value.trim(), n = i;
  if (!answer) return say('Speak or type an answer first.');
  stopMic(); clearInterval(timer); $('submit').disabled = true; say('Reviewing your answer…');
  let f, note = '';
  try { f = await post('/api/feedback', { question: questions[n], answer }); }
  catch { f = offline(answer); note = 'Practice mode: a rough score from length and examples, not AI.'; }
  scores[n] = Number(f.score) || 0;
  $('feedback').replaceChildren(...[`⭐ ${scores[n]} / 10`, `✅ ${f.good}`, `💡 ${f.improve}`, f.sample && `Try: ${f.sample}`, note]
    .filter(Boolean).map(t => Object.assign(document.createElement('p'), { textContent: t })));
  $('submit').hidden = true; $('next').hidden = false;
  $('next').textContent = n === questions.length - 1 ? 'See my report' : 'Next question →';
};
$('next').onclick = () => {
  if (++i < questions.length) return show();
  $('room').hidden = true; $('report').hidden = false;
  $('total').textContent = `Average score: ${(scores.reduce((a, b) => a + b, 0) / scores.length).toFixed(1)} / 10`;
  $('summary').replaceChildren(...questions.map((q, k) => Object.assign(document.createElement('li'), { textContent: `${q} (${scores[k]}/10)` })));
};
