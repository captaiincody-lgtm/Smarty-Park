/* Smarty Park — game code.
   Models: assets/models/smartypark.gltf.json (built by tools/blender/build_models.py)
   Voices: assets/audio/voice/*.mp3 sprites (tools/voice/render_voice.py, Kokoro TTS)
   Music/SFX: assets/audio/music/*.mp3, assets/audio/sfx.mp3 (tools/music/compose.py, GeneralUser GS + TinySoundFont)
   Questions: data/questions.json (tools/questions/build.mjs) */
'use strict';
(() => {
/* ================= helpers ================= */
const $ = s => document.querySelector(s);
const R = n => Math.floor(Math.random() * n);
const pick = a => a[R(a.length)];
const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = R(i + 1); [a[i], a[j]] = [a[j], a[i]] } return a };
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;
const D = Math.PI / 180, PI = Math.PI;
function seeded(a) { return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296 } }

/* ================= save ================= */
const KEY = 'smartypark_v1';
const DEF = { owned: ['c_blue', 'a_tramp'], eq: { color: 'c_blue', hat: null, face: null, back: null }, best: {}, played: 0, first: 0, answered: 0, missed: [], need: 4, music: true, voiceMode: 'natural', voiceName: null, trophies: {} };
let S = JSON.parse(JSON.stringify(DEF));
try { const raw = localStorage.getItem(KEY); if (raw) { const o = JSON.parse(raw); S = Object.assign(S, o); S.eq = Object.assign({}, DEF.eq, o.eq || {}); S.trophies = o.trophies || {} } } catch (e) { }
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)) } catch (e) { } };
const owns = id => S.owned.includes(id);

/* ================= audio core ================= */
let AC = null; const G = {};
function ac() {
  try {
    if (!AC) {
      AC = new (window.AudioContext || window.webkitAudioContext)();
      for (const k of ['music', 'sfx', 'voice']) { G[k] = AC.createGain(); G[k].connect(AC.destination) }
      G.music.gain.value = 1; G.sfx.gain.value = .9; G.voice.gain.value = 1;
    }
    if (AC.state === 'suspended') AC.resume();
  } catch (e) { }
  return AC;
}
const bufCache = {};
function loadBuf(url) {
  if (!bufCache[url]) bufCache[url] = fetch(url).then(r => { if (!r.ok) throw new Error(url); return r.arrayBuffer() })
    .then(b => new Promise((res, rej) => ac().decodeAudioData(b, res, rej)));
  bufCache[url].catch(() => { delete bufCache[url] });
  return bufCache[url];
}
function tone(f, d, type, vol, when, slide) { const a = ac(); if (!a) return; const t = a.currentTime + (when || 0); const o = a.createOscillator(), g = a.createGain(); o.type = type || 'sine'; o.frequency.setValueAtTime(f, t); if (slide) o.frequency.exponentialRampToValueAtTime(slide, t + d); g.gain.setValueAtTime(vol || .1, t); g.gain.exponentialRampToValueAtTime(.001, t + d); o.connect(g); g.connect(G.sfx); o.start(t); o.stop(t + d + .05) }
const SYN = {
  jump() { tone(300, .16, 'sine', .07, 0, 620) }, flip() { tone(400, .3, 'triangle', .06, 0, 1100) },
  boing() { tone(150, .32, 'square', .045, 0, 540) }, quack() { tone(520, .12, 'square', .05, 0, 300); tone(500, .12, 'square', .04, .14, 280) },
  correct() { [523, 659, 784, 1047].forEach((f, i) => tone(f, .2, 'triangle', .14, i * .08)) }, wrong() { tone(900, .55, 'sine', .12, 0, 180) },
  win() { [523, 659, 784, 1047].forEach((f, i) => tone(f, .22, 'triangle', .14, i * .1)) }, click() { tone(700, .06, 'triangle', .07) }
};
function sfx(name, vol) {
  const a = ac(); if (!a) return;
  const seg = DATA.audio && DATA.audio.sfx && DATA.audio.sfx[name];
  if (!seg) { if (SYN[name]) SYN[name](); return }
  loadBuf('assets/audio/sfx.mp3').then(b => { const s = a.createBufferSource(), g = a.createGain(); g.gain.value = vol == null ? 1 : vol; s.buffer = b; s.connect(g); g.connect(G.sfx); s.start(0, seg[0], seg[1]) }).catch(() => { if (SYN[name]) SYN[name]() });
}

/* music: seamless loops rendered from a real soundfont */
const MUS = { on: S.music !== false, cur: null, src: null, g: null, want: 'park' };
async function setSong(id) {
  MUS.want = id; if (!MUS.on || !AC || !DATA.audio) return; if (MUS.cur === id) return; MUS.cur = id;
  let buf; try { buf = await loadBuf(`assets/audio/music/${id}.mp3`) } catch (e) { MUS.cur = null; return }
  if (MUS.cur !== id || !MUS.on) return;
  const meta = DATA.audio[id], t = AC.currentTime; fadeOutSong(.4);
  const s = AC.createBufferSource(), g = AC.createGain(); s.buffer = buf; s.loop = true; s.loopStart = meta.loopStart; s.loopEnd = meta.loopEnd;
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(id === 'quiz' ? .5 : .62, t + .9); s.connect(g); g.connect(G.music); s.start(t, meta.loopStart);
  MUS.src = s; MUS.g = g;
}
function fadeOutSong(tc) { if (!MUS.src) return; const s = MUS.src, g = MUS.g; try { g.gain.setTargetAtTime(0, AC.currentTime, tc || .3) } catch (e) { } setTimeout(() => { try { s.stop() } catch (e) { } }, 2000); MUS.src = null }
function musicOn(v) { MUS.on = v; S.music = v; save(); const b = $('#bMusic'); b.textContent = v ? '🎵 Music' : '🔇 Music'; b.setAttribute('aria-pressed', v); if (v) { MUS.cur = null; ac(); setSong(MUS.want) } else { fadeOutSong(.2); MUS.cur = null } }
function duck(on) { if (G.music && AC) try { G.music.gain.setTargetAtTime(on ? .22 : 1, AC.currentTime, .15) } catch (e) { } }
document.addEventListener('visibilitychange', () => { if (!AC) return; try { document.hidden ? AC.suspend() : AC.resume() } catch (e) { } });

/* voice: natural Kokoro clips; device speech only as a fallback */
let vtok = 0, vsrc = [];
function stopVoice() { vtok++; vsrc.forEach(s => { try { s.stop() } catch (e) { } }); vsrc = []; try { speechSynthesis.cancel() } catch (e) { } duck(false) }
async function sayClips(clips, fallback) {
  stopVoice(); const tok = vtok, a = ac();
  if (S.voiceMode !== 'device' && DATA.voice && a) {
    try {
      const segs = clips.map(k => DATA.voice.clips[k]); if (segs.some(x => !x)) throw new Error('clip');
      const bufs = await Promise.all(segs.map(x => loadBuf(`assets/audio/voice/${x[0]}.mp3`)));
      if (tok !== vtok) return;
      if (a.state === 'suspended') await a.resume();
      let t = a.currentTime + .05;
      segs.forEach((seg, i) => {
        const s = a.createBufferSource(); s.buffer = bufs[i]; s.connect(G.voice); s.start(t, seg[1], seg[2]); t += seg[2] + .1; vsrc.push(s);
        if (i === segs.length - 1) s.onended = () => { if (tok === vtok) duck(false) };
      });
      duck(true); return;
    } catch (e) { if (tok !== vtok) return }
  }
  speakDevice(fallback);
}
const NOVELTY = /albert|bad news|bahh|bells|boing|bubbles|cellos|good news|jester|organ|superstar|trinoids|whisper|wobble|zarvox|fred|junior|ralph|kathy|deranged|hysterical/i;
function vScore(v) { const n = v.name; let s = 0; if (/^en[-_]US/i.test(v.lang)) s += 30; else if (/^en/i.test(v.lang)) s += 10; else return -999; if (NOVELTY.test(n)) return -500; if (/natural|neural/i.test(n)) s += 100; if (/premium/i.test(n)) s += 90; if (/enhanced/i.test(n)) s += 70; if (/online/i.test(n)) s += 40; if (/google us english/i.test(n)) s += 45; if (/\b(ava|samantha|allison|zoe|nicky|evan|aria|jenny|michelle|emma|susan|ana)\b/i.test(n)) s += 30; return s }
let VOICES = []; function loadVoices() { try { VOICES = speechSynthesis.getVoices().filter(v => vScore(v) > -100).sort((a, b) => vScore(b) - vScore(a)) } catch (e) { VOICES = [] } }
if ('speechSynthesis' in window) { loadVoices(); try { speechSynthesis.onvoiceschanged = loadVoices } catch (e) { } }
function speakDevice(parts) {
  if (!('speechSynthesis' in window) || !parts) return; const tok = vtok;
  setTimeout(() => { if (tok !== vtok) return; try { if (!VOICES.length) loadVoices(); const v = (S.voiceName && VOICES.find(x => x.name === S.voiceName)) || VOICES[0]; const arr = (Array.isArray(parts) ? parts : [parts]).filter(Boolean); duck(true); arr.forEach((p, i) => { const u = new SpeechSynthesisUtterance(p); u.lang = v ? v.lang : 'en-US'; if (v) u.voice = v; u.rate = .9; if (i === arr.length - 1) u.onend = u.onerror = () => { if (tok === vtok) duck(false) }; speechSynthesis.speak(u) }) } catch (e) { } }, 80);
}

/* ================= data ================= */
const DATA = { q: null, voice: null, audio: null, coaster: null };
const getJSON = u => fetch(u).then(r => { if (!r.ok) throw new Error(u); return r.json() });

/* ================= Professor Pickles (2D mascot in the UI) ================= */
const pickles = () => `<svg viewBox="0 0 120 170" aria-label="Professor Pickles"><ellipse cx="60" cy="163" rx="36" ry="6" fill="rgba(0,0,0,.18)"/>
<path d="M18 92 Q4 78 10 60" stroke="#2f6b1f" stroke-width="7" fill="none" stroke-linecap="round"/><circle cx="10" cy="58" r="7" fill="#6cc24a" stroke="#2f6b1f" stroke-width="3"/>
<path d="M102 96 Q116 104 112 120" stroke="#2f6b1f" stroke-width="7" fill="none" stroke-linecap="round"/>
<rect x="20" y="28" width="80" height="132" rx="40" fill="#6cc24a" stroke="#2f6b1f" stroke-width="4"/>
<g fill="#4ea832"><circle cx="34" cy="120" r="4"/><circle cx="86" cy="128" r="5"/><circle cx="40" cy="146" r="3.5"/><circle cx="80" cy="108" r="3"/><circle cx="66" cy="150" r="4"/><circle cx="30" cy="96" r="3"/></g>
<polygon points="26,30 60,12 94,30 60,46" fill="#2b2350"/><rect x="46" y="32" width="28" height="12" rx="3" fill="#2b2350"/><path d="M90 31 L94 52" stroke="#ffd23f" stroke-width="3"/><circle cx="94" cy="55" r="5" fill="#ffd23f"/>
<circle cx="44" cy="68" r="15" fill="#fff" stroke="#2b2350" stroke-width="4"/><circle cx="76" cy="68" r="15" fill="#fff" stroke="#2b2350" stroke-width="4"/><path d="M59 68 h2" stroke="#2b2350" stroke-width="4"/>
<circle cx="47" cy="70" r="6.5" fill="#2b2350"/><circle cx="73" cy="70" r="6.5" fill="#2b2350"/><circle cx="49" cy="68" r="2" fill="#fff"/><circle cx="75" cy="68" r="2" fill="#fff"/>
<circle cx="32" cy="92" r="6" fill="#ff9fb8" opacity=".8"/><circle cx="88" cy="92" r="6" fill="#ff9fb8" opacity=".8"/>
<path d="M60 90 C50 84 38 88 36 96 C42 92 50 94 60 96 C70 94 78 92 84 96 C82 88 70 84 60 90Z" fill="#7a4a24"/>
<path d="M46 104 Q60 120 74 104 Z" fill="#b3123c" stroke="#2b2350" stroke-width="3" stroke-linejoin="round"/></svg>`;
$('#tpk').innerHTML = pickles();

/* ================= prizes ================= */
const ITEMS = [
  { id: 'c_blue', kind: 'color', name: 'Blue Buddy', hex: '#3b82f6' }, { id: 'c_red', kind: 'color', name: 'Ketchup Red', hex: '#ef4444' }, { id: 'c_green', kind: 'color', name: 'Pickle Green', hex: '#22c55e' }, { id: 'c_purple', kind: 'color', name: 'Grape Jelly', hex: '#8b5cf6' }, { id: 'c_orange', kind: 'color', name: 'Cheesy Orange', hex: '#fb923c' }, { id: 'c_pink', kind: 'color', name: 'Bubblegum', hex: '#f472b6' }, { id: 'c_gold', kind: 'color', name: 'Shiny Gold', hex: '#facc15' }, { id: 'c_rainbow', kind: 'color', name: 'Rainbow Magic', hex: 'rainbow' },
  { id: 'h_party', kind: 'hat', name: 'Party Hat', icon: '🥳', node: 'Hat_party' }, { id: 'h_crown', kind: 'hat', name: 'Royal Crown', icon: '👑', node: 'Hat_crown' }, { id: 'h_cowboy', kind: 'hat', name: 'Cowpoke Hat', icon: '🤠', node: 'Hat_cowboy' }, { id: 'h_prop', kind: 'hat', name: 'Propeller Cap', icon: '🚁', node: 'Hat_prop' }, { id: 'h_chef', kind: 'hat', name: 'Chef Hat', icon: '👨‍🍳', node: 'Hat_chef' }, { id: 'h_viking', kind: 'hat', name: 'Viking Helmet', icon: '🛡️', node: 'Hat_viking' },
  { id: 'f_shades', kind: 'face', name: 'Cool Shades', icon: '😎', node: 'Face_shades' }, { id: 'f_stache', kind: 'face', name: 'Silly Mustache', icon: '🥸', node: 'Face_stache' }, { id: 'f_nose', kind: 'face', name: 'Clown Nose', icon: '🤡', node: 'Face_nose' },
  { id: 'b_cape', kind: 'back', name: 'Super Cape', icon: '🦸', node: 'Back_cape' }, { id: 'b_pack', kind: 'back', name: 'Backpack', icon: '🎒', node: 'Back_pack' }, { id: 'b_wings', kind: 'back', name: 'Fairy Wings', icon: '🧚', node: 'Back_wings' },
  { id: 'c_mint', kind: 'color', name: 'Minty Fresh', hex: '#2dd4bf' }, { id: 'c_navy', kind: 'color', name: 'Midnight Blue', hex: '#1e40af' }, { id: 'c_lime', kind: 'color', name: 'Lime Zing', hex: '#84cc16' }, { id: 'c_galaxy', kind: 'color', name: 'Galaxy Swirl', hex: 'galaxy' },
  { id: 'h_wizard', kind: 'hat', name: 'Wizard Hat', icon: '🧙', node: 'Hat_wizard' }, { id: 'h_pirate', kind: 'hat', name: 'Pirate Hat', icon: '🏴‍☠️', node: 'Hat_pirate' }, { id: 'h_bunny', kind: 'hat', name: 'Bunny Ears', icon: '🐰', node: 'Hat_bunny' }, { id: 'h_astro', kind: 'hat', name: 'Space Helmet', icon: '👨‍🚀', node: 'Hat_astro' }, { id: 'h_flower', kind: 'hat', name: 'Flower Crown', icon: '🌸', node: 'Hat_flower' },
  { id: 'f_stars', kind: 'face', name: 'Star Glasses', icon: '🤩', node: 'Face_stars' }, { id: 'f_patch', kind: 'face', name: 'Pirate Eyepatch', icon: '🦜', node: 'Face_patch' }, { id: 'f_hearts', kind: 'face', name: 'Heart Glasses', icon: '😍', node: 'Face_hearts' },
  { id: 'b_jet', kind: 'back', name: 'Jetpack', icon: '🚀', node: 'Back_jet', glide: true }, { id: 'b_dragon', kind: 'back', name: 'Dragon Wings', icon: '🐉', node: 'Back_dragon', glide: true }, { id: 'b_shell', kind: 'back', name: 'Turtle Shell', icon: '🐢', node: 'Back_shell' }, { id: 'b_balloons', kind: 'back', name: 'Balloon Bunch', icon: '🎈', node: 'Back_balloons', glide: true },
  { id: 'a_tramp', kind: 'area', name: 'Boing Trampoline', icon: '🤸', verb: 'Bounce!' }, { id: 'a_slide', kind: 'area', name: 'Super Slide', icon: '🛝', verb: 'Slide down!' }, { id: 'a_swing', kind: 'area', name: 'Swings', icon: '🌀', verb: 'Swing!' }, { id: 'a_merry', kind: 'area', name: 'Merry-Go-Round', icon: '🎠', verb: 'Spin!' }, { id: 'a_seesaw', kind: 'area', name: 'Seesaw', icon: '🦆', verb: 'Seesaw with Sir Quacks!' }, { id: 'a_coaster', kind: 'area', name: 'Roller Coaster', icon: '🎢', verb: 'Ride the coaster!' },
  { id: 'a_ferris', kind: 'area', name: 'Ferris Wheel', icon: '🎡', verb: 'Ride the Ferris wheel!' }, { id: 'a_flyer', kind: 'area', name: 'Super Flyer', icon: '🦸', verb: 'Fly like a superhero!' }, { id: 'a_cups', kind: 'area', name: 'Spinning Teacups', icon: '🫖', verb: 'Spin the teacups!' }, { id: 'a_zip', kind: 'area', name: 'Zip Line', icon: '🧗', verb: 'Zip down the line!' }, { id: 'a_spring', kind: 'area', name: 'Dino Bouncer', icon: '🦕', verb: 'Ride the dino!' }, { id: 'a_bars', kind: 'area', name: 'Monkey Bars', icon: '🐒', verb: 'Swing across!' }
];
const ITEM = Object.fromEntries(ITEMS.map(i => [i.id, i]));
const prizeIcon = it => it.kind === 'color' ? (it.hex === 'rainbow' ? '🌈' : it.hex === 'galaxy' ? '🌌' : `<span class="sw" style="background:${it.hex};width:52px;height:52px"></span>`) : it.icon;

/* ================= UI plumbing ================= */
const modal = $('#modal'), card = $('#card');
const isOpen = () => modal.classList.contains('on');
let pendingCheer = false;
function open(html) { card.innerHTML = html; modal.classList.add('on'); document.body.classList.add('busy'); card.scrollTop = 0 }
function close() { setSong('park'); modal.classList.remove('on'); document.body.classList.remove('busy'); hidePk(); stopVoice(); Q = null; updHUD(); if (pendingCheer) { pendingCheer = false; AN.cheer = 2.6; ringBell() } }
let toastT = 0; function toast(t) { const el = $('#toast'); el.textContent = t; el.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => el.classList.remove('on'), 3200) }
function updHUD() { const n = S.owned.length - DEF.owned.length, tr = Object.values(S.trophies || {}).filter(Boolean).length; $('#prizes').textContent = `Prizes: ${n} of ${ITEMS.length - DEF.owned.length} · 🏆 ${tr}` }
const starStr = n => '★'.repeat(n) + '☆'.repeat(5 - n);
function confetti(n) { const cols = ['#ff5fa2', '#ffd23f', '#4cc3ff', '#5fd35a', '#8b5cf6', '#ff8a3d']; for (let i = 0; i < (n || 40); i++) { const c = document.createElement('i'); c.className = 'conf'; c.style.left = Math.random() * 100 + 'vw'; c.style.background = pick(cols); c.style.setProperty('--dx', (Math.random() * 200 - 100) + 'px'); c.style.animationDelay = Math.random() * .4 + 's'; document.body.appendChild(c); setTimeout(() => c.remove(), 2200) } }
function cheerText(t) { const el = document.createElement('div'); el.className = 'cheer'; el.textContent = t; document.body.appendChild(el); setTimeout(() => el.remove(), 1250) }

/* ================= subject menu ================= */
const quizWon = z => (S.best[z.id] || 0) >= S.need;
function subjStats(sub) { const won = sub.quizzes.filter(quizWon).length, stars = sub.quizzes.reduce((a, z) => a + (S.best[z.id] || 0), 0); return { won, stars, n: sub.quizzes.length } }
function openLearn() {
  sfx('click'); if (!DATA.q) { toast('Still loading questions…'); return }
  open(`<button class="x" data-x aria-label="Close">✕</button><h2>Pick a subject!</h2><p class="sub">Every subject has 5 or more quizzes. Get ${S.need} or more stars on a quiz to win a prize. 🎁</p><div class="subs">${DATA.q.subjects.map(s => { const st = subjStats(s); return `<button class="sb" style="background:${s.col}" data-subj="${s.id}"><span class="ic">${s.icon}</span><span><b>${s.name}</b><small>${st.won === st.n ? '🏆 All quizzes won!' : `✅ ${st.won} of ${st.n} quizzes won`}</small></span></button>` }).join('')}</div>`);
}
function openSubject(id) {
  sfx('click'); const sub = DATA.q.subjects.find(s => s.id === id); if (!sub) return; const nextUp = sub.quizzes.findIndex(z => !quizWon(z));
  open(`<button class="x" data-x aria-label="Close">✕</button><button class="back" data-learn>← Subjects</button><h2>${sub.icon} ${sub.name}</h2><p class="sub">Pick a quiz! Each one has 5 questions.</p><div class="qzs">${sub.quizzes.map((z, i) => { const b = S.best[z.id] || 0, won = quizWon(z); return `<button class="qz ${won ? 'won' : ''} ${i === nextUp ? 'next' : ''}" data-qz="${sub.id}|${i}" style="--c:${sub.col}"><span class="qn">Quiz ${i + 1}</span><span class="qi">${z.icon}</span><b>${esc(z.name)}</b><small class="stars">${starStr(b)}</small>${i === nextUp ? '<em>Next up!</em>' : won ? '<em class="w">Won ✓</em>' : ''}</button>` }).join('')}</div>`);
}


/* ================= quiz ================= */
let Q = null; const recent = {};
function buildQuiz(sub) { /* sub = a quiz: {id, questions} */
  const rec = recent[sub.id] || [], kinds = {}, out = [];
  const pool = shuffle(sub.questions.filter(q => !rec.includes(q.id))).concat(shuffle(sub.questions.filter(q => rec.includes(q.id))));
  for (const q of pool) { if (out.length >= 5) break; if ((kinds[q.k] || 0) >= 2 && q.k !== 'static') continue; kinds[q.k] = (kinds[q.k] || 0) + 1; out.push(q) }
  for (const q of pool) { if (out.length >= 5) break; if (!out.includes(q)) out.push(q) }
  recent[sub.id] = rec.concat(out.map(q => q.id)).slice(-Math.max(0, sub.questions.length - 5));
  if (DATA.voice) new Set(out.map(q => (DATA.voice.clips[q.id + ':q'] || [])[0]).filter(Boolean)).forEach(f => loadBuf(`assets/audio/voice/${f}.mp3`).catch(() => { }));
  return out;
}
function startQuiz(sid, qi) { setSong('quiz'); const sub = DATA.q.subjects.find(s => s.id === sid), quiz = sub.quizzes[qi]; Q = { sub, quiz, qi, list: buildQuiz(quiz), i: 0, score: 0, first: true, res: [], lock: false }; renderQ() }
function renderQ() {
  const q = Q.list[Q.i]; Q.first = true; Q.lock = false;
  open(`<button class="x" data-x aria-label="Quit quiz">✕</button>
<div class="qhead"><span class="tag" style="background:${Q.sub.col}">${Q.sub.icon} ${Q.sub.name} · Quiz ${Q.qi + 1}: ${esc(Q.quiz.name)}</span><span class="dots">${Q.list.map((_, i) => `<i class="${i < Q.i ? (Q.res[i] ? 'ok' : 'meh') : i === Q.i ? 'now' : ''}">${i < Q.i ? (Q.res[i] ? '★' : '✓') : i + 1}</i>`).join('')}</span><button class="say" data-say>🔊 Hear it</button></div>
<div class="q">${esc(q.q)}</div><div class="show">${q.s}</div>
<div class="choices">${q.choices.map((t, i) => `<button class="ch" data-c="${i}"><span class="k">${i + 1}</span>${esc(t)}</button>`).join('')}</div>`);
}
function hearQ() { if (!Q) return; const q = Q.list[Q.i]; sayClips([q.id + ':q'], [q.tts]) }
const CHEER = ['Pickle-tastic!', "You're a BIG DILL!", 'Brain power!', 'Wowza!', 'Correct-a-mundo!', 'Super duper!', 'Nailed it!', 'Smarty pants!'];
const AGAIN = ["Now you've got it!", 'Yes! You learned it!', "That's the one!"];
function choose(i) {
  if (!Q || Q.lock) return; const q = Q.list[Q.i], btn = card.querySelector(`[data-c="${i}"]`); if (!btn || btn.disabled) return;
  if (i === q.a) {
    Q.lock = true; btn.classList.add('yes'); S.answered++; if (Q.first) { Q.score++; S.first++ } Q.res[Q.i] = Q.first; save(); sfx('correct'); confetti(30);
    cheerText(Q.first ? pick(CHEER) : pick(AGAIN)); stopVoice(); hidePk();
    setTimeout(() => { if (!Q) return; Q.i++; if (Q.i >= Q.list.length) results(); else renderQ() }, 1500);
  } else {
    btn.classList.add('no'); btn.disabled = true; sfx('wrong', .8);
    if (Q.first) { Q.first = false; S.missed.unshift({ s: Q.sub.name, q: q.q, a: q.choices[q.a] }); S.missed = S.missed.slice(0, 15); save() }
    showPk(q);
  }
}
function showPk(q) {
  const lines = DATA.q.lines.wrong, li = R(lines.length); const pk = $('#pk');
  pk.innerHTML = `${pickles()}<div class="bub" role="dialog" aria-live="polite"><b>${esc(lines[li])}</b><p>${esc(q.w)}</p><div class="row"><button class="btn" data-again style="background:var(--lime);color:#fff">Try again!</button><button class="say" data-pksay>🔊 Hear it</button></div></div>`;
  pk.classList.add('on'); pk._say = { clips: ['wrong' + li, q.id + ':w'], fb: [lines[li], q.ttsW] }; stopVoice();
  setTimeout(() => { const b = pk.querySelector('[data-again]'); if (b) b.focus() }, 50);
}
function hidePk() { $('#pk').classList.remove('on') }
$('#pk').addEventListener('click', e => { if (e.target.closest('[data-again]')) { sfx('click'); hidePk(); stopVoice() } else if (e.target.closest('[data-pksay]')) { const s = $('#pk')._say; if (s) sayClips(s.clips, s.fb) } });

function results() {
  const sc = Q.score, sub = Q.sub, quiz = Q.quiz; S.played++; S.best[quiz.id] = Math.max(S.best[quiz.id] || 0, sc); save(); const pass = sc >= S.need; const newT = checkTrophy(sub); if (newT) { pendingCheer = true; setTimeout(() => sfx('unlock'), 900) }
  const msg = sc === 5 ? 'PERFECT! Professor Pickles is doing a happy dance!' : pass ? 'Awesome job, smarty!' : sc >= S.need - 1 ? 'Sooo close! You can do it!' : "Every brain needs practice — even mine, and I'm a pickle!";
  Q.picks = pass ? (sc === 5 ? 2 : 1) : 0; if (pass) { sfx('win'); confetti(70) }
  const top = `<div class="res"><h2 style="margin-right:0">${pass ? 'You did it!' : 'Nice try!'}</h2><div class="bigstars">${[0, 1, 2, 3, 4].map(i => `<i style="animation-delay:${i * .15}s;color:${i < sc ? '#f5b400' : '#d9d3f5'}">★</i>`).join('')}</div><p class="sub">${msg}</p>${newT ? `<div class="tnew">${trophySVG(newT, 70)}<span>New <b>${TIERS[newT].n}</b> trophy for ${esc(sub.name)}!<small>It's on the Trophy Shelf in the park.</small></span></div>` : ''}`;
  if (pass) renderPrize(top);
  else open(top + `<p class="sub">You need ${S.need} stars to win a prize.</p><div class="acts"><button class="btn" data-qz="${sub.id}|${Q.qi}" style="background:var(--lime);color:#fff">🔁 Try again</button><button class="btn" data-subj="${sub.id}">📚 Other quizzes</button><button class="btn" data-x style="background:#fff">🛝 Go play</button></div></div>`);
}
function renderPrize(top) {
  const un = ITEMS.filter(i => !owns(i.id));
  if (!un.length) { open((top || '<div class="res">') + `<h2 style="margin-right:0">You own EVERYTHING!</h2><p class="sub">You're a super-star genius. Keep practicing to beat your best stars!</p><div class="acts"><button class="btn" data-x>🛝 Go play</button>${nextQuizBtn()}<button class="btn" data-learn>📚 Subjects</button></div></div>`); return }
  const areas = shuffle(un.filter(i => i.kind === 'area')), cos = shuffle(un.filter(i => i.kind !== 'area')); let opts = []; if (areas.length) opts.push(areas.shift()); opts = opts.concat(cos.slice(0, 3)); if (opts.length < 4) opts = opts.concat(areas.slice(0, 4 - opts.length)); opts = shuffle(opts);
  open((top || '<div class="res">') + `<h2 style="margin-right:0;font-size:30px">🎁 Pick ${Q.picks > 1 ? 'a prize (you get 2!)' : 'your prize!'}</h2><div class="prz">${opts.map(o => `<button class="pz ${o.kind === 'area' ? 'area' : ''}" data-p="${o.id}"><span class="em">${prizeIcon(o)}</span>${esc(o.name)}<small>${o.kind === 'area' ? 'Playground ride' : o.kind === 'color' ? 'Body color' : o.kind === 'hat' ? 'Hat' : o.kind === 'face' ? 'Face fun' : 'Back gear'}</small></button>`).join('')}</div></div>`);
}
function nextQuizBtn() { if (!Q) return ''; const n = Q.qi + 1; return n < Q.sub.quizzes.length ? `<button class="btn" data-qz="${Q.sub.id}|${n}" style="background:var(--sky);color:#fff">➡️ Quiz ${n + 1}</button>` : '' }
function takePrize(id) {
  const it = ITEM[id]; if (!it || owns(id)) return; S.owned.push(id); if (it.kind !== 'area') S.eq[it.kind] = id; save(); sfx(it.kind === 'area' ? 'unlock' : 'win'); confetti(50); applyCos(); refreshLocks(); pendingCheer = true;
  if (it.kind === 'area') { markNew(id); toast(`New ride unlocked: ${it.name}! Look for the spinning star ⭐`) } else toast(it.glide ? `You're wearing your ${it.name}! Hold JUMP in the air to glide!` : `You're wearing your ${it.name}!`);
  Q.picks--;
  if (Q.picks > 0) renderPrize('<div class="res"><h2 style="margin-right:0">One more!</h2>');
  else open(`<div class="res"><div class="show"><span class="em" style="font-size:80px">${prizeIcon(it)}</span></div><h2 style="margin-right:0">${esc(it.name)} is yours!</h2><p class="sub">${it.kind === 'area' ? 'Go find it in the park and hit PLAY!' : 'Check out your new look!'}</p><div class="acts"><button class="btn" data-x style="background:var(--lime);color:#fff">🛝 Go play</button>${nextQuizBtn()}<button class="btn" data-learn>📚 Subjects</button></div></div>`);
}

/* ================= trophies ================= */
const TIERS = [{ n: 'No trophy yet', c: '#d9d3f5' }, { n: 'Bronze', c: '#cd7f32' }, { n: 'Silver', c: '#c7d0db' }, { n: 'Gold', c: '#ffcc00' }, { n: 'Diamond', c: '#7dd3fc' }];
function tierFor(sub) { const n = sub.quizzes.length, won = sub.quizzes.filter(quizWon).length; if (sub.quizzes.every(z => (S.best[z.id] || 0) >= 5)) return 4; if (won === n) return 3; if (won >= Math.ceil(n / 2)) return 2; return won >= 1 ? 1 : 0 }
function checkTrophy(sub) { const t = tierFor(sub), old = S.trophies[sub.id] || 0; if (t > old) { S.trophies[sub.id] = t; save(); updShelf(); return t } return 0 }
const trophySVG = (tier, sz) => `<svg viewBox="0 0 64 64" width="${sz || 64}" height="${sz || 64}" aria-hidden="true"><path d="M18 8h28v10c0 10-6 18-14 18S18 28 18 18z" fill="${TIERS[tier].c}" stroke="#2b2350" stroke-width="2.5"/><path d="M18 12h-8c0 9 4 14 10 15M46 12h8c0 9-4 14-10 15" fill="none" stroke="${TIERS[tier].c}" stroke-width="4"/><rect x="28" y="36" width="8" height="10" fill="${TIERS[tier].c}" stroke="#2b2350" stroke-width="2"/><rect x="19" y="46" width="26" height="9" rx="2" fill="#8a5322" stroke="#2b2350" stroke-width="2"/>${tier === 4 ? '<path d="M32 14l2.5 5 5.5.8-4 3.9 1 5.5-5-2.6-5 2.6 1-5.5-4-3.9 5.5-.8z" fill="#fff"/>' : tier ? '<circle cx="32" cy="20" r="4" fill="#fff" opacity=".7"/>' : ''}</svg>`;
function trophyGoal(sub, t) { const n = sub.quizzes.length, won = sub.quizzes.filter(quizWon).length; return t === 0 ? 'Win 1 quiz for Bronze' : t === 1 ? `Win ${Math.ceil(n / 2) - won} more for Silver` : t === 2 ? `Win ${n - won} more for Gold` : t === 3 ? 'Get ★★★★★ on every quiz for Diamond' : 'Diamond! You are a champion!' }
function openTrophies() {
  sfx('click'); if (!DATA.q) return; const have = DATA.q.subjects.filter(s => (S.trophies[s.id] || 0) > 0).length;
  open(`<button class="x" data-x aria-label="Close">✕</button><h2>🏆 Trophy Shelf</h2><p class="sub">${have} of ${DATA.q.subjects.length} subjects have a trophy. Win quizzes to go Bronze → Silver → Gold → Diamond!</p><div class="tro">${DATA.q.subjects.map(s => { const t = S.trophies[s.id] || 0; return `<button class="trc ${t ? '' : 'none'}" data-subj="${s.id}" style="--c:${s.col}"><span class="tsv">${trophySVG(t, 72)}</span><b>${s.icon} ${s.name}</b><span class="tn" style="color:${t ? '#2b2350' : '#9d97b8'}">${TIERS[t].n}</span><small>${trophyGoal(s, t)}</small></button>` }).join('')}</div>`);
}
/* 3D trophy shelf in the park */
let SHELF = null; const tierMats = {}, plaqueMats = {};
function updShelf() {
  if (!SHELF || !DATA.q) return;
  DATA.q.subjects.forEach((sub, k) => {
    const slot = SHELF.slots[k]; if (!slot) return; if (slot.userData.tro) { slot.remove(slot.userData.tro); slot.userData.tro = null }
    const t = S.trophies[sub.id] || 0; if (!t) return;
    const tr = clone('Trophy'); tr.scale.setScalar(1.15);
    tr.traverse(o => { if (!o.isMesh) return; if (o.material.name === 'TrophyMetal') o.material = tierMats[t] || (tierMats[t] = new THREE.MeshToonMaterial({ color: TIERS[t].c, gradientMap: grad, emissive: new THREE.Color(TIERS[t].c).multiplyScalar(t === 4 ? .45 : .2) })); else if (o.material.name === 'TrophyPlaque') o.material = plaqueMats[sub.id] || (plaqueMats[sub.id] = new THREE.MeshToonMaterial({ color: sub.col, gradientMap: grad })) });
    slot.add(tr); slot.userData.tro = tr;
  });
}

/* ================= closet ================= */
let ctab = 'color';
function openCloset() {
  const kinds = [['color', 'Colors'], ['hat', 'Hats'], ['face', 'Faces'], ['back', 'Backs'], ['area', 'Rides']]; const list = ITEMS.filter(i => i.kind === ctab);
  open(`<button class="x" data-x aria-label="Close">✕</button><h2>👕 Closet</h2><p class="sub">Tap something you own to wear it. Gray ones are still locked — win quizzes to get them!</p><div class="tabs">${kinds.map(([k, n]) => `<button data-tab="${k}" class="${k === ctab ? 'on' : ''}">${n}</button>`).join('')}</div><div class="prz">${list.map(o => { const own = owns(o.id), on = S.eq[o.kind] === o.id; return `<button class="pz ${own ? 'own' : 'lockd'} ${on ? 'on' : ''}" data-w="${o.id}"><span class="em">${own ? prizeIcon(o) : '❓'}</span>${own ? esc(o.name) : 'Locked'}<small>${o.kind === 'area' ? (own ? 'Unlocked!' : 'Win a quiz') : on ? 'Wearing ✓' : own ? 'Tap to wear' : 'Win a quiz'}</small></button>` }).join('')}</div>`);
}
function wear(id) { const it = ITEM[id]; if (!it || !owns(id) || it.kind === 'area') return; sfx('click'); if (it.kind === 'color') S.eq.color = id; else S.eq[it.kind] = S.eq[it.kind] === id ? null : id; save(); applyCos(); openCloset() }

/* ================= grown-ups ================= */
let resetArm = false;
function openGrown() {
  const pct = S.played ? Math.round(S.first / Math.max(1, S.played * 5) * 100) : 0; const subs = DATA.q ? DATA.q.subjects : [];
  open(`<button class="x" data-x aria-label="Close">✕</button><h2>For grown-ups</h2><p class="sub">Progress is saved on this device.</p>
<table class="gtable"><tr><th>Subject</th><th>Quizzes won</th><th>Stars</th></tr>${subs.map(s => { const st = subjStats(s); return `<tr><td>${s.icon} ${s.name}</td><td class="n">${st.won} of ${st.n}</td><td class="n">${st.stars} of ${st.n * 5}</td></tr>` }).join('')}<tr><td>Quizzes finished</td><td class="n" colspan="2">${S.played}</td></tr><tr><td>Right on the first try</td><td class="n" colspan="2">${S.first} (${pct}%)</td></tr></table>
<h3 style="margin:0 0 6px">Recently missed (worth practicing)</h3>${S.missed.length ? `<ul class="miss">${S.missed.map(m => `<li><b>${esc(m.s)}:</b> ${esc(m.q)} → <b>${esc(m.a)}</b></li>`).join('')}</ul>` : '<p class="note">Nothing missed yet!</p>'}
<h3 style="margin:16px 0 6px">Settings</h3>
<div class="set"><label for="need">Stars needed to win a prize</label><select id="need">${[3, 4, 5].map(n => `<option ${n === S.need ? 'selected' : ''}>${n}</option>`).join('')}</select></div>
<div class="set"><label for="vmode">Voice for the 🔊 Hear it buttons</label><select id="vmode"><option value="natural" ${S.voiceMode !== 'device' ? 'selected' : ''}>Smarty Park voices (natural)</option><option value="device" ${S.voiceMode === 'device' ? 'selected' : ''}>This device's voice</option></select><button class="btn" id="vtest">🔊 Test</button></div>
<div class="set"><label for="mvol">Music</label><select id="mvol"><option value="1" ${MUS.on ? 'selected' : ''}>On</option><option value="0" ${MUS.on ? '' : 'selected'}>Off</option></select></div>
<div class="set"><button class="btn" id="reset" style="background:#fee2e2">Reset all progress</button></div>
<h3 style="margin:16px 0 6px">What's covered</h3>
<p class="note"><b>Math</b> (Common Core Grade 1): adding and subtracting within 20, missing numbers, word problems, tens and ones, comparing numbers with &gt; &lt; =, counting to 120, telling time to the hour and half hour, shapes, halves and fourths, measuring, tally marks.<br><b>Reading</b> (Grade 1 foundational skills): sh / ch / th digraphs, blends, short vowels, magic E, rhymes, sight words, syllables, capitals and end marks, short story questions.<br><b>Science</b> (NGSS Grade 1): sound and vibration, light, shadows and mirrors, plant and animal parts, parents and babies, Sun, Moon and star patterns, seasons.<br><b>Social studies</b>: maps, map keys, globes and directions, rules and citizenship, community helpers, needs and wants, goods and services, past and present, US symbols.<br><b>Art</b>: primary and secondary colors, warm and cool colors, tints, lines, patterns, portraits, landscapes, sculpture, texture. <b>Music</b>: high and low, loud and soft, fast and slow, beat, rests, instrument families.<br><b>Spelling</b>: short-vowel words, letter teams, magic E, sight words, missing letters. <b>Geography</b>: land and water, our planet, where we live, directions, animals and neighbors around the world. <b>Health</b>: healthy foods, food groups, germs and hygiene, sleep and exercise, body parts and senses. <b>Safety</b>: road, fire, home, playground and weather safety, and knowing trusted grown-ups. <b>Feelings &amp; Friends</b>: naming feelings, calm-down tools, friendship, solving problems, a never-give-up mindset. <b>Time &amp; Money</b>: days, months, seasons, coins and counting money, clock basics.<br>Voices: narrator and Professor Pickles are recorded with the open-source Kokoro voice model. Standards differ a little by state.</p>`);
}

/* ================= card events ================= */
card.addEventListener('click', e => {
  const t = e.target.closest('button'); if (!t) return;
  if (t.hasAttribute('data-x')) { sfx('click'); close(); return }
  if (t.dataset.subj) { openSubject(t.dataset.subj); return }
  if (t.dataset.qz) { sfx('click'); const [sid, qi] = t.dataset.qz.split('|'); startQuiz(sid, +qi); return }
  if (t.hasAttribute('data-learn')) { openLearn(); return }
  if (t.dataset.c != null) { choose(+t.dataset.c); return }
  if (t.hasAttribute('data-say')) { hearQ(); return }
  if (t.dataset.p) { takePrize(t.dataset.p); return }
  if (t.dataset.tab) { sfx('click'); ctab = t.dataset.tab; openCloset(); return }
  if (t.dataset.w) { wear(t.dataset.w); return }
  if (t.id === 'vtest') { sayClips(['hello', 'sample'], ["Hi there! I'm Professor Pickles.", 'Which word rhymes with cat? Is it hat, dog, or cup?']); return }
  if (t.id === 'reset') { if (!resetArm) { resetArm = true; t.textContent = 'Tap again to really reset'; return } S = JSON.parse(JSON.stringify(DEF)); save(); resetArm = false; applyCos(); refreshLocks(); updHUD(); toast('Progress reset'); openGrown(); return }
});
card.addEventListener('change', e => { if (e.target.id === 'need') { S.need = +e.target.value; save() } if (e.target.id === 'vmode') { S.voiceMode = e.target.value; save() } if (e.target.id === 'mvol') { ac(); musicOn(e.target.value === '1') } });
$('#bLearn').onclick = openLearn; $('#bTrophy').onclick = openTrophies; $('#bMusic').onclick = () => { ac(); musicOn(!MUS.on) }; $('#bCloset').onclick = () => { sfx('click'); openCloset() }; $('#bGrown').onclick = () => { sfx('click'); resetArm = false; openGrown() };

/* ================= 3D WORLD ================= */
const V = (x, y, z) => new THREE.Vector3(x, y, z);
let renderer, scene, camera, GL = null, ok3d = typeof THREE !== 'undefined';
try { if (ok3d) { renderer = new THREE.WebGLRenderer({ canvas: $('#game'), antialias: true }); renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2)); renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap } } catch (e) { ok3d = false; $('#err').textContent = 'This device could not start the 3D playground, but quizzes still work!' }
let grad, bodyMat;
const MATC = {};
function toonFor(m) {
  const n = (m && m.name) || ''; if (n === 'BodyColor') return bodyMat; if (MATC[n]) return MATC[n];
  const k = n.split('_'); let o = { color: '#cccccc' };
  if (/^M[TG]?_[0-9a-f]{6}/i.test(n)) { o.color = '#' + k[1]; if (n.startsWith('MT_')) { o.transparent = true; o.opacity = (+k[2] || 80) / 100; o.depthWrite = false; o.side = THREE.DoubleSide } if (n.startsWith('MG_')) o.emissive = new THREE.Color('#' + k[1]).multiplyScalar(.28) }
  const mm = new THREE.MeshToonMaterial(Object.assign({ gradientMap: grad }, o)); mm.name = n; return MATC[n] = mm;
}
function clone(name) { const o = GL.getObjectByName(name); if (!o) { console.warn('missing model', name); return new THREE.Group() } const c = o.clone(true); c.position.set(0, 0, 0); c.rotation.set(0, 0, 0); return c }
function node(root, name) { return root.getObjectByName(name) }

const player = ok3d ? new THREE.Group() : null;
const NODES = {}; const ST = {}; let CO = null; const SPOTS = []; const COLL = []; const DECOR = { trees: [], clouds: [], bflies: [], flowers: [] };
let star = null, starFor = null, school = null;
const RIDE_ANG = { a_tramp: 30, a_swing: 90, a_merry: 150, a_seesaw: 210, a_slide: 270 };

function buildWorld() {
  scene = new THREE.Scene(); scene.background = new THREE.Color('#8fdcff'); scene.fog = new THREE.Fog('#8fdcff', 60, 150);
  camera = new THREE.PerspectiveCamera(55, 1, .1, 400);
  grad = new THREE.DataTexture(new Uint8Array([120, 190, 255]), 3, 1, THREE.LuminanceFormat); grad.minFilter = grad.magFilter = THREE.NearestFilter; grad.needsUpdate = true;
  bodyMat = new THREE.MeshToonMaterial({ color: '#3b82f6', gradientMap: grad });
  scene.add(new THREE.HemisphereLight('#ffffff', '#5aa845', .55));
  const sun = new THREE.DirectionalLight('#fff3d6', .62); sun.position.set(18, 34, 14); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); const sc = sun.shadow.camera; sc.left = -48; sc.right = 48; sc.top = 48; sc.bottom = -48; sc.far = 110; sun.shadow.bias = -.0006; scene.add(sun);
  scene.add(new THREE.AmbientLight('#ffffff', .08));
  GL.traverse(o => { if (o.isMesh) { o.material = toonFor(o.material); o.castShadow = true; o.receiveShadow = true } });
  { const s = new THREE.Mesh(new THREE.SphereGeometry(7, 24, 16), new THREE.MeshBasicMaterial({ color: '#ffe066', fog: false })); s.position.set(45, 48, -80); scene.add(s) }
  const ground = clone('Ground'); ground.traverse(o => { if (o.isMesh) o.castShadow = false }); scene.add(ground);
  school = clone('School'); scene.add(school); NODES.qmark = node(school, 'QMark'); NODES.bell = node(school, 'Bell');
  COLL.push({ t: 'b', x: 0, z: 0, hx: 2.25, hz: 1.9, yaw: 0, top: 9 });
  SPOTS.push({ id: 'school', p: V(0, 0, 2.9), r: 3.2, label: '📚 Learn & Win!' });
  // rides
  for (const id of Object.keys(RIDE_ANG)) {
    const a = RIDE_ANG[id] * D, g = clone('Ride_' + id.slice(2)); g.position.set(Math.sin(a) * 14.5, 0, Math.cos(a) * 14.5); scene.add(g);
    const sg = clone('Sign_' + id); sg.position.copy(g.position).add(id === 'a_swing' ? V(0, 0, 2.6) : id === 'a_seesaw' ? V(1.2, 0, 2.3) : id === 'a_slide' ? V(1.8, 0, 3.4) : V(0, 0, 3.4)); scene.add(sg);
    ST[id] = { g, sg, exit: g.position.clone().add(id === 'a_swing' ? V(-1.15, 0, 2.6) : id === 'a_seesaw' ? V(4.2, 0, 1.4) : id === 'a_slide' ? V(0, 0, 5.8) : V(0, 0, 3.3)) };
    SPOTS.push({ id, p: g.position.clone().add(id === 'a_slide' ? V(0, 0, 2.5) : V(0, 0, 0)), r: id === 'a_slide' ? 3.6 : 3.8 });
  }
  const P = id => ST[id].g.position;
  ST.a_tramp.mat = node(ST.a_tramp.g, 'TrampMat'); ST.a_tramp.coll = { t: 'c', x: P('a_tramp').x, z: P('a_tramp').z, r: 2.1, top: .9, bounce: true, ride: 'a_tramp' };
  ST.a_swing.sw = [0, 1].map(i => ({ p: node(ST.a_swing.g, 'SwingPivot' + i), seat: node(ST.a_swing.g, 'SwingSeat' + i) }));
  for (const sx of [-2.4, 2.4]) for (const sz of [-1.4, 1.4]) COLL.push({ t: 'c', x: P('a_swing').x + sx, z: P('a_swing').z + sz, r: .25, top: 9, ride: 'a_swing' });
  ST.a_merry.rot = node(ST.a_merry.g, 'MerryRot'); ST.a_merry.seat = node(ST.a_merry.g, 'MerrySeat'); ST.a_merry.coll = { t: 'c', x: P('a_merry').x, z: P('a_merry').z, r: 2.45, top: .57, plat: 'merry', ride: 'a_merry' };
  ST.a_seesaw.piv = node(ST.a_seesaw.g, 'SeesawPivot'); ST.a_seesaw.seat = node(ST.a_seesaw.g, 'SeesawSeat'); ST.a_seesaw.duck = node(ST.a_seesaw.g, 'Duck');
  COLL.push({ t: 'c', x: P('a_seesaw').x, z: P('a_seesaw').z, r: .7, top: 1.05, ride: 'a_seesaw' });
  COLL.push({ t: 'b', x: P('a_slide').x, z: P('a_slide').z - 2.15, hx: 1.0, hz: 1.0, yaw: 0, top: 3.62, ride: 'a_slide' });
  [ST.a_tramp.coll, ST.a_merry.coll].forEach(c => COLL.push(c));
  // coaster
  const pts = DATA.coaster.points.map(p => V(p[0], p[1], p[2])); const curve = new THREE.CatmullRomCurve3(pts, true);
  const track = clone('Coaster'); scene.add(track); const cart = clone('CoasterCart'); scene.add(cart);
  const st0 = pts[0].clone(), inward = V(-st0.x, 0, -st0.z).normalize();
  CO = { curve, cart, len: curve.getLength() };
  ST.a_coaster = { g: track, extra: [cart], sg: clone('Sign_a_coaster'), exit: st0.clone().setY(0).add(inward.clone().multiplyScalar(3.2)) };
  ST.a_coaster.sg.position.copy(st0).setY(0).add(inward.clone().multiplyScalar(2.6)).add(V(1.6, 0, 0)); scene.add(ST.a_coaster.sg);
  SPOTS.push({ id: 'a_coaster', p: st0.clone().setY(0).add(inward.clone().multiplyScalar(1.4)), r: 3.6 });
  placeCart(0);
  buildNewRides();
  // scenery (seeded so it looks the same every visit)
  const rnd = seeded(7); const types = ['Tree_round', 'Tree_round2', 'Tree_blossom', 'Tree_lemon', 'Tree_lilac', 'Tree_pine'];
  const addTree = (x, z, s, inside) => { const t = clone(types[Math.floor(rnd() * types.length)]); t.position.set(x, 0, z); t.scale.setScalar(s); t.rotation.y = rnd() * 6.28; scene.add(t); let cn = null; t.traverse(o => { if (!cn && /^Canopy/.test(o.name)) cn = o }); DECOR.trees.push({ n: cn || t, ph: rnd() * 6 }); if (inside) COLL.push({ t: 'c', x, z, r: .45 * s, top: 9 }) };
  for (let i = 0; i < 56; i++) { const a = rnd() * PI * 2, r = 48 + rnd() * 28; addTree(Math.sin(a) * r, Math.cos(a) * r, .9 + rnd() * .7) }
  for (const a of [10, 35, 85, 150, 205, 232, 290, 320]) addTree(Math.sin(a * D) * 40.5, Math.cos(a * D) * 40.5, .95, true);
  for (const a of [0, 60, 120, 180, 240, 300]) addTree(Math.sin(a * D) * 19.5, Math.cos(a * D) * 19.5, .85, true);
  const okSpot = (x, z, pad) => { const r = Math.hypot(x, z); if (r > 21.5 && r < 27) return false; if (r > 30 && r < 32.2) return false; if (r < 11.5 || r > 42) return false; for (const s of SPOTS) if (Math.hypot(x - s.p.x, z - s.p.z) < pad + (s.big || 3.2)) return false; return true };
  for (let i = 0, n = 0; i < 700 && n < 210; i++) { const a = rnd() * PI * 2, r = 11.5 + rnd() * 30.5; const x = Math.sin(a) * r, z = Math.cos(a) * r; if (!okSpot(x, z, 1)) continue; const f = clone(['Flower_pink', 'Flower_yellow', 'Flower_white', 'Flower_purple'][n % 4]); f.position.set(x, 0, z); f.scale.setScalar(1.1 + rnd() * .5); f.rotation.y = rnd() * 6; f.traverse(o => { if (o.isMesh) o.castShadow = false }); scene.add(f); DECOR.flowers.push({ n: f, ph: rnd() * 6 }); n++ }
  for (let i = 0, n = 0; i < 200 && n < 10; i++) { const a = rnd() * PI * 2, r = 15 + rnd() * 6; const x = Math.sin(a) * r, z = Math.cos(a) * r; if (!okSpot(x, z, 2)) continue; const b = clone('Bush'); b.position.set(x, 0, z); b.rotation.y = rnd() * 6; scene.add(b); COLL.push({ t: 'c', x, z, r: .9, top: .95 }); n++ }
  for (let i = 0; i < 7; i++) { const a = (i / 7 + .03) * PI * 2, r = 28.6; const x = Math.sin(a) * r, z = Math.cos(a) * r; if (Math.hypot(x - st0.x, z - st0.z) < 5) continue; const k = clone('Rock'); k.position.set(x, 0, z); k.rotation.y = a; scene.add(k); COLL.push({ t: 'c', x, z, r: .9, top: .75 }) }
  for (const a of [45, 135, 225, 315]) { const r = 7.0, x = Math.sin(a * D) * r, z = Math.cos(a * D) * r; const b = clone('Bench'); b.position.set(x, 0, z); b.rotation.y = a * D + PI; scene.add(b); COLL.push({ t: 'b', x, z, hx: 1.15, hz: .5, yaw: a * D + PI, top: .62 }) }
  for (let i = 0; i < 10; i++) { const c = clone('Cloud'); c.position.set(rnd() * 140 - 70, 22 + rnd() * 10, -60 + rnd() * 80); c.scale.setScalar(.8 + rnd() * .7); c.traverse(o => { if (o.isMesh) o.castShadow = false }); scene.add(c); DECOR.clouds.push(c) }
  for (let i = 0; i < 7; i++) { const b = clone('Butterfly'); b.scale.setScalar(1.6); scene.add(b); const a = rnd() * PI * 2, r = 12 + rnd() * 14; DECOR.bflies.push({ n: b, c: V(Math.sin(a) * r, 0, Math.cos(a) * r), ph: rnd() * 10, sp: .5 + rnd() * .5, wl: node(b, 'BWingL'), wr: node(b, 'BWingR') }) }
  star = clone('Star'); star.scale.setScalar(.6); star.visible = false; scene.add(star);
  // locked rides become see-through ghosts
  for (const id of Object.keys(ST)) { const st = ST[id]; st.parts = []; [st.g, ...(st.extra || [])].forEach(root => root.traverse(o => { if (o.isMesh) { const gm = o.material.clone(); gm.transparent = true; gm.opacity = .28; gm.depthWrite = false; st.parts.push({ o, m: o.material, gm }) } })) }
  buildPlayer();
}
function findAll(root, re) { const out = []; if (root) root.traverse(o => { if (re.test(o.name)) out.push(o) }); return out }
function buildNewRides() {
  const at = (ang, r) => V(Math.sin(ang * D) * r, 0, Math.cos(ang * D) * r);
  const add = (id, pos, yaw, signOff, spotOff, spotR, exitOff, big) => {
    const g = clone('Ride_' + id.slice(2)); g.position.copy(pos); g.rotation.y = yaw; scene.add(g);
    const L = v => v.clone().applyAxisAngle(V(0, 1, 0), yaw).add(pos);
    const sg = clone('Sign_' + id); sg.position.copy(L(signOff)).setY(0); scene.add(sg);
    ST[id] = { g, sg, L, yaw, exit: L(exitOff).setY(0) }; SPOTS.push({ id, p: L(spotOff).setY(0), r: spotR, big }); return ST[id];
  };
  const box = (st, lx, lz, hx, hz, top, ride) => { const c = st.L(V(lx, 0, lz)); COLL.push({ t: 'b', x: c.x, z: c.z, hx, hz, yaw: st.yaw, top, ride }) };
  const cyl = (st, lx, lz, r, top, ride, extra) => { const c = st.L(V(lx, 0, lz)); const o = Object.assign({ t: 'c', x: c.x, z: c.z, r, top, ride }, extra || {}); COLL.push(o); return o };
  let st = add('a_ferris', at(180, 37), 0, V(4.4, 0, 2.4), V(0, 0, 2.5), 3.6, V(0, 0, 3.4), 7);
  st.wheel = node(st.g, 'FerrisWheel'); st.cars = [0, 1, 2, 3, 4, 5, 6, 7].map(i => node(st.g, 'FerrisCar' + i)); st.seats = [0, 1, 2, 3, 4, 5, 6, 7].map(i => node(st.g, 'FerrisSeat' + i));
  box(st, 0, 0, 3.3, 1.6, .27, 'a_ferris'); for (const x of [-2.8, 2.8]) for (const z of [-1.15, 1.15]) cyl(st, x, z, .3, 12, 'a_ferris');
  st = add('a_flyer', at(125, 36), 0, V(3.2, 0, 3.0), V(0, 0, 2.6), 3.2, V(0, 0, 3.0), 6);
  st.rot = node(st.g, 'FlyerRot'); st.hang = [0, 1, 2, 3].map(i => node(st.g, 'FlyerHang' + i)); st.seat = node(st.g, 'FlyerSeat0');
  cyl(st, 0, 0, 1.7, .3, 'a_flyer'); cyl(st, 0, 0, .5, 12, 'a_flyer');
  const za = 255 * D; st = add('a_zip', at(255, 36.5), za, V(-4.2, 0, -2.6), V(-8.3, 0, -.6), 2.6, V(8.8, 0, 0), 9);
  st.trolley = node(st.g, 'ZipTrolley'); st.tx0 = st.trolley.position.x;
  box(st, -7, 0, .8, .8, 12, 'a_zip'); box(st, 7, 0, .8, .8, .88, 'a_zip');
  const ba = 55 * D; st = add('a_bars', at(55, 36), ba, V(0, 0, -2.6), V(-4.3, 0, 0), 2.6, V(4.4, 0, 0), 5);
  for (const x of [-3.3, 3.3]) for (const z of [-.55, .55]) cyl(st, x, z, .15, 12, 'a_bars');
  st = add('a_cups', at(330, 14.5), 0, V(2.8, 0, 4.2), V(0, 0, 0), 3.9, V(0, 0, 4.4), 4.5);
  st.base = node(st.g, 'CupsBase'); st.cups = [0, 1, 2].map(i => node(st.g, 'Cup' + i)); st.seat = node(st.g, 'CupSeat0');
  st.coll = cyl(st, 0, 0, 3.45, .37, 'a_cups', { plat: 'cups' }); cyl(st, 0, 0, .9, 12, 'a_cups');
  st = add('a_spring', at(90, 7.4), 0, V(2.3, 0, .4), V(0, 0, 1.2), 2.4, V(0, 0, 1.9), 2);
  st.body = node(st.g, 'SpringBody'); st.seat = node(st.g, 'SpringSeat'); st.by = st.body.position.y;
  cyl(st, 0, 0, .75, 1.5, 'a_spring');
  // trophy shelf on the plaza
  const sh = clone('TrophyShelf'); sh.position.set(-7.4, 0, 0); scene.add(sh);
  SHELF = { g: sh, slots: [...Array(12)].map((_, k) => node(sh, 'Slot' + k)) };
  COLL.push({ t: 'b', x: -7.4, z: 0, hx: 2.45, hz: .6, yaw: 0, top: 12 });
  SPOTS.push({ id: 'shelf', p: V(-7.4, 0, 1.6), r: 2.6, label: '🏆 Trophy Shelf' });
  updShelf();
}
function placeCart(u) { const q = CO.curve.getPointAt(u), tg = CO.curve.getTangentAt(u); CO.cart.position.set(q.x, q.y + .32, q.z); CO.cart.lookAt(q.x + tg.x, q.y + .32 + tg.y, q.z + tg.z) }
function ghost(st, b) { st.parts.forEach(p => { p.o.material = b ? p.gm : p.m; p.o.castShadow = !b }); st.sg.visible = b; if (st.coll) st.coll.off = b }
function refreshLocks() { if (!GL) return; Object.keys(ST).forEach(id => ghost(ST[id], !owns(id))); COLL.forEach(c => { if (c.ride && c !== ST.a_tramp.coll && c !== ST.a_merry.coll) c.off = !owns(c.ride) }) }
function markNew(id) { if (!GL) return; starFor = id; const s = SPOTS.find(x => x.id === id); star.position.set(s.p.x, 6, s.p.z); star.visible = true }
function ringBell() { AN.bell = 2 }

/* ---------- player ---------- */
function buildPlayer() {
  const p = clone('Player'); player.add(p); scene.add(player); player.position.set(0, 0, 7);
  for (const n of ['Rig', 'BodyRoot', 'Torso', 'Head', 'ArmL', 'ArmR', 'LegL', 'LegR', 'EyeL', 'EyeR', 'Mouth', 'MouthO', 'Tuft', 'HatAnchor', 'FaceAnchor', 'BackAnchor']) NODES[n] = node(p, n);
  NODES.MouthO.visible = false; NODES.hatBase = NODES.HatAnchor.position.y;
  player.traverse(o => { if (o.isMesh) o.castShadow = true });
  applyCos();
}
const COS = { hat: null, face: null, back: null, prop: null, wings: null, cape: null, flames: [], balloons: null, ears: [] };
function applyCos() {
  if (!GL) return; const c = ITEM[S.eq.color]; if (c && c.hex[0] === '#') bodyMat.color.set(c.hex);
  for (const [kind, anchor] of [['hat', 'HatAnchor'], ['face', 'FaceAnchor'], ['back', 'BackAnchor']]) {
    if (COS[kind]) { NODES[anchor].remove(COS[kind]); COS[kind] = null }
    const it = ITEM[S.eq[kind]]; if (it && it.node) { COS[kind] = clone(it.node); COS[kind].traverse(o => { if (o.isMesh) o.castShadow = true }); NODES[anchor].add(COS[kind]) }
  }
  NODES.Tuft.visible = !COS.hat;
  COS.prop = COS.hat && node(COS.hat, 'Prop'); COS.cape = COS.back && node(COS.back, 'CapeFlap'); COS.wings = COS.back && findAll(COS.back, /^Wing[LR]/); COS.flames = findAll(COS.back, /^JetFlame/); COS.balloons = COS.back && findAll(COS.back, /^Balloons$/)[0]; COS.ears = findAll(COS.hat, /^Ear[LR]/);
}

/* ================= input ================= */
const keys = {}; const IN = { jumpBuf: 0, jumpHeld: false, sprint: false };
const touch = matchMedia('(pointer:coarse)').matches || 'ontouchstart' in window;
if (touch) { document.body.classList.add('touch'); $('#hint').classList.add('hidden') } else $('#joy').classList.add('hidden');
addEventListener('keydown', e => {
  const k = e.key.toLowerCase();
  if (isOpen()) { if (Q && !$('#pk').classList.contains('on') && /^[1-4]$/.test(k)) choose(+k - 1); else if ($('#pk').classList.contains('on') && (k === 'enter' || k === ' ')) { e.preventDefault(); $('#pk [data-again]').click() } else if (k === 'escape') close(); return }
  if (k === ' ') { e.preventDefault(); if (!keys[' ']) IN.jumpBuf = .15; IN.jumpHeld = true }
  if (k === 'e' || k === 'enter') { e.preventDefault(); doAction() }
  keys[k] = true;
});
addEventListener('keyup', e => { const k = e.key.toLowerCase(); keys[k] = false; if (k === ' ') IN.jumpHeld = false });
addEventListener('blur', () => { for (const k in keys) keys[k] = false; IN.jumpHeld = false; IN.sprint = false });
document.addEventListener('gesturestart', e => e.preventDefault());
const joy = { x: 0, y: 0, id: null }; const J = $('#joy'), K = $('#knob');
J.addEventListener('pointerdown', e => { joy.id = e.pointerId; try { J.setPointerCapture(e.pointerId) } catch (_) { } moveJ(e) });
J.addEventListener('pointermove', e => { if (e.pointerId === joy.id) moveJ(e) });
const endJ = e => { if (e.pointerId !== joy.id) return; joy.id = null; joy.x = joy.y = 0; K.style.transform = '' };
J.addEventListener('pointerup', endJ); J.addEventListener('pointercancel', endJ);
function moveJ(e) { const r = J.getBoundingClientRect(), max = r.width * .36; let dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height / 2); const l = Math.hypot(dx, dy); if (l > max) { dx *= max / l; dy *= max / l } K.style.transform = `translate(${dx}px,${dy}px)`; joy.x = dx / max; joy.y = dy / max }
const hold = (el, down, up) => { el.addEventListener('pointerdown', e => { e.preventDefault(); try { el.setPointerCapture(e.pointerId) } catch (_) { } el.classList.add('on'); down() }); const u = () => { el.classList.remove('on'); up() }; el.addEventListener('pointerup', u); el.addEventListener('pointercancel', u) };
hold($('#jumpB'), () => { IN.jumpBuf = .15; IN.jumpHeld = true; ac() }, () => { IN.jumpHeld = false });
hold($('#sprintB'), () => { IN.sprintTouch = true }, () => { IN.sprintTouch = false });
$('#act').addEventListener('click', () => doAction());

/* ================= physics ================= */
const PR = .42;                                 // player radius
const PH = { vel: V(0, 0, 0), ground: true, coyote: 0, jumps: 0, surf: null, lastY: 0, airT: 0 };
const GRAV_UP = 27, GRAV_DOWN = 40, JUMP1 = 11.2, JUMP2 = 10, WALK = 6.2, RUN = 10.5;
function physStep(dt) {
  const P = player.position, v = PH.vel;
  let mx = 0, mz = 0;
  if (!isOpen()) { if (keys.arrowup || keys.w) mz -= 1; if (keys.arrowdown || keys.s) mz += 1; if (keys.arrowleft || keys.a) mx -= 1; if (keys.arrowright || keys.d) mx += 1; mx += joy.x; mz += joy.y }
  const l = Math.hypot(mx, mz); if (l > 1) { mx /= l; mz /= l }
  IN.sprint = !!(keys.shift || IN.sprintTouch || Math.hypot(joy.x, joy.y) > .97);
  const top = IN.sprint ? RUN : WALK, acc = PH.ground ? 46 : 20;
  for (const ax of ['x', 'z']) { const want = (ax === 'x' ? mx : mz) * top, d = want - v[ax], s = acc * dt; v[ax] += clamp(d, -s, s) }
  // jumping: buffer + coyote time + double jump (with a flip!)
  if (IN.jumpBuf > 0) {
    if (PH.ground || PH.coyote > 0) { v.y = JUMP1; PH.jumps = 1; PH.ground = false; PH.coyote = 0; IN.jumpBuf = 0; AN.sqV += 4; SYN.jump(); dust(P, 5, .5) }
    else if (PH.jumps < 2) { v.y = JUMP2; PH.jumps = 2; IN.jumpBuf = 0; AN.flip = .001; SYN.flip(); dust(P, 4, .3) }
  }
  IN.jumpBuf = Math.max(0, IN.jumpBuf - dt); PH.coyote = Math.max(0, PH.coyote - dt);
  if (!PH.ground) { v.y -= (v.y > 0 && IN.jumpHeld ? GRAV_UP : GRAV_DOWN) * dt; const gl = ITEM[S.eq.back]; if (gl && gl.glide && IN.jumpHeld && v.y < -2.6) { v.y = -2.6; PH.gliding = true } else PH.gliding = false }
  const prevY = P.y; P.x += v.x * dt; P.z += v.z * dt; P.y += v.y * dt;
  // walls: push out of solid colliders we are not standing on top of
  for (const c of COLL) {
    if (c.off || P.y >= c.top - .05 || prevY >= c.top - .05) continue;
    if (c.top - P.y < .38 && PH.ground) continue; // small step: handled by ground snap below
    if (c.t === 'c') { const dx = P.x - c.x, dz = P.z - c.z, d = Math.hypot(dx, dz), m = c.r + PR; if (d < m && d > 1e-4) { P.x = c.x + dx / d * m; P.z = c.z + dz / d * m; const n = V(dx / d, 0, dz / d), vn = v.x * n.x + v.z * n.z; if (vn < 0) { v.x -= vn * n.x; v.z -= vn * n.z } } }
    else { const cs = Math.cos(-c.yaw), sn = Math.sin(-c.yaw), lx = (P.x - c.x) * cs - (P.z - c.z) * sn, lz = (P.x - c.x) * sn + (P.z - c.z) * cs; const ex = c.hx + PR, ez = c.hz + PR; if (Math.abs(lx) < ex && Math.abs(lz) < ez) { let nx = 0, nz = 0, px = ex - Math.abs(lx), pz = ez - Math.abs(lz); let ox = lx, oz = lz; if (px < pz) { ox = Math.sign(lx || 1) * ex; nx = Math.sign(lx || 1) } else { oz = Math.sign(lz || 1) * ez; nz = Math.sign(lz || 1) } const c2 = Math.cos(c.yaw), s2 = Math.sin(c.yaw); P.x = c.x + ox * c2 - oz * s2; P.z = c.z + ox * s2 + oz * c2; const wx = nx * c2 - nz * s2, wz = nx * s2 + nz * c2, vn = v.x * wx + v.z * wz; if (vn < 0) { v.x -= vn * wx; v.z -= vn * wz } } }
  }
  const rr = Math.hypot(P.x, P.z); if (rr > 42.6) { P.x *= 42.6 / rr; P.z *= 42.6 / rr }
  // ground: the highest surface under our feet that we came down onto (or can step up to)
  let gh = 0, surf = null;
  for (const c of COLL) {
    if (c.off || c.top > 8) continue; let inside;
    if (c.t === 'c') inside = Math.hypot(P.x - c.x, P.z - c.z) < c.r + PR * .3;
    else { const cs = Math.cos(-c.yaw), sn = Math.sin(-c.yaw), lx = (P.x - c.x) * cs - (P.z - c.z) * sn, lz = (P.x - c.x) * sn + (P.z - c.z) * cs; inside = Math.abs(lx) < c.hx + PR * .3 && Math.abs(lz) < c.hz + PR * .3 }
    if (inside && c.top > gh && (prevY >= c.top - .38)) { gh = c.top; surf = c }
  }
  if (P.y <= gh) {
    const impact = -v.y; P.y = gh;
    if (!PH.ground && impact > 1) {
      if (surf && surf.bounce) { v.y = clamp(impact * .92, 13, 20) + (IN.jumpHeld ? 3 : 0); PH.jumps = 1; AN.sqV -= 5; SYN.boing(); if (ST.a_tramp.mat) AN.trampHit = 1; PH.ground = false; PH.surf = surf; return }
      AN.sqV -= clamp(impact * .35, 1, 6); if (impact > 7) { sfx('land', clamp(impact / 20, .2, .7)); dust(P, 8, .7) }
      AN.flip = 0;
    }
    if (surf && surf.bounce && !PH.ground) { }
    v.y = 0; PH.ground = true; PH.jumps = 0; PH.surf = surf;
  } else if (PH.ground) {
    if (P.y - gh < .4 && v.y <= 0) { P.y = gh; PH.surf = surf } // walking down a small step
    else { PH.ground = false; PH.coyote = .12 }
  }
  // riding the spinning merry-go-round like a moving platform
  const platW = PH.surf ? (PH.surf.plat === 'merry' ? AN.merryW : PH.surf.plat === 'cups' ? AN.cupsW : 0) : 0;
  if (PH.ground && PH.surf && platW) { const c = PH.surf, a = platW * dt, dx = P.x - c.x, dz = P.z - c.z, cs = Math.cos(a), sn = Math.sin(a); P.x = c.x + dx * cs + dz * sn; P.z = c.z - dx * sn + dz * cs; player.rotation.y += a }
}

/* ================= particles ================= */
const PUFFS = [];
function dust(p, n, spread) {
  if (!GL) return;
  for (let i = 0; i < n; i++) {
    let d = PUFFS.find(x => x.life <= 0);
    if (!d) { if (PUFFS.length > 60) return; const m = new THREE.Mesh(new THREE.IcosahedronGeometry(.22, 0), new THREE.MeshToonMaterial({ color: '#ffffff', gradientMap: grad, transparent: true })); scene.add(m); d = { m, life: 0, v: V() }; PUFFS.push(d) }
    const a = Math.random() * PI * 2; d.m.position.set(p.x + Math.cos(a) * spread * .5, p.y + .15, p.z + Math.sin(a) * spread * .5); d.v.set(Math.cos(a) * (1 + Math.random() * 2) * spread, .6 + Math.random(), Math.sin(a) * (1 + Math.random() * 2) * spread); d.life = .55 + Math.random() * .3; d.max = d.life; d.m.visible = true;
  }
}
function updPuffs(dt) { for (const d of PUFFS) { if (d.life <= 0) continue; d.life -= dt; const k = 1 - d.life / d.max; d.m.position.addScaledVector(d.v, dt); d.v.multiplyScalar(1 - dt * 3); d.m.scale.setScalar(.6 + k * 1.6); d.m.material.opacity = Math.max(0, .85 * (1 - k)); if (d.life <= 0) d.m.visible = false } }

/* ================= animation ================= */
const AN = { cupsW: 0, t: 0, blink: 0, blinkT: 2, idle: 0, phase: 0, sq: 1, sqV: 0, flip: 0, cheer: 0, bell: 0, hat: 0, hatV: 0, prevVy: 0, bank: 0, yawPrev: 0, merryW: 0, trampHit: 0, stepSide: 0, cur: {} };
function sm(key, target, k) { const c = AN.cur; if (c[key] == null) c[key] = target; c[key] += (target - c[key]) * k; return c[key] }
function animate(dt, pose) {
  const N = NODES, v = PH.vel, sp = Math.hypot(v.x, v.z), k = 1 - Math.exp(-dt * 14), t = (AN.t += dt);
  const ground = !ride && PH.ground, air = !ride && !PH.ground;
  const amt = clamp(sp / WALK, 0, 1), run = clamp((sp - WALK - .3) / (RUN - WALK - .3), 0, 1);
  if (ground && sp > .3) { const prev = AN.phase; AN.phase += dt * (7 + sp * 1.05); if (Math.floor(prev / PI) !== Math.floor(AN.phase / PI)) { if (run > .4) { dust(player.position, 2, .25); sfx('step', .35) } else if (amt > .5) sfx('step', .18) } }
  AN.idle = ground && sp < .3 && !AN.cheer ? AN.idle + dt : 0;
  let lL = 0, lR = 0, aLx = 0, aRx = 0, aLz = -.1, aRz = .1, bob = 0, lean = 0, headY = 0, headX = 0, mouthO = false;
  if (pose === 'sit') { lL = lR = -1.45; aLx = aRx = -.7; aLz = -.05; aRz = .05 }
  else if (pose === 'wee') { lL = lR = -1.45; aLz = -2.6 + Math.sin(t * 10) * .15; aRz = 2.6 - Math.sin(t * 10) * .15; mouthO = true }
  else if (pose === 'bounce') { aLz = -2.5; aRz = 2.5; lL = .3; lR = -.2; mouthO = true }
  else if (pose === 'fly') { aLx = aRx = -3.05; aLz = -.12; aRz = .12; lL = .05; lR = -.05; mouthO = true }
  else if (pose === 'hang') { const s2 = Math.sin(t * 6) * .35; aLz = -2.95; aRz = 2.95; lL = s2; lR = -s2 * .6; mouthO = true }
  else if (pose === 'monkey') { const s2 = Math.sin(t * 7.5); aLz = -2.95; aRz = 2.95; aLx = s2 * .45; aRx = -s2 * .45; lL = Math.sin(t * 7.5 + 1) * .5; lR = lL * .8 }
  else if (pose === 'climb') { const c = Math.sin(t * 9) * .7; lL = c; lR = -c; aLx = -2.6 - c * .4; aRx = -2.6 + c * .4 }
  else if (air) {
    mouthO = true; if (PH.gliding) { aLz = -1.5; aRz = 1.5; lL = .2; lR = -.2 } else
    if (v.y > 0) { aLz = -2.4; aRz = 2.4; lL = .55; lR = -.35 } else { const f = Math.sin(t * 22) * .45; aLz = -1.7 + f; aRz = 1.7 - f; lL = .25 + f * .3; lR = -.25 - f * .3 }
  } else {
    const s = Math.sin(AN.phase); const sw = (.65 + .4 * run) * amt;
    lL = s * sw; lR = -s * sw; aLx = -s * (.55 + .45 * run) * amt - .35 * run; aRx = s * (.55 + .45 * run) * amt - .35 * run;
    bob = Math.abs(Math.cos(AN.phase)) * (.07 + .06 * run) * amt; lean = .07 * amt + .2 * run;
    if (amt < .05) { aLz = -.1 - Math.sin(t * 1.8) * .04; aRz = .1 + Math.sin(t * 1.8) * .04; if (AN.idle > 3) headY = Math.sin(t * .6) * .35; if (AN.idle > 7 && (AN.idle % 7) < 2.2) { aRz = 2.7; aRx = Math.sin(t * 12) * .35; headX = -.08 } }
  }
  if (AN.cheer > 0) { AN.cheer -= dt; aLz = -2.6 + Math.sin(t * 12) * .3; aRz = 2.6 + Math.sin(t * 12) * .3; mouthO = true; bob = Math.abs(Math.sin(t * 8)) * .45; lL = Math.sin(t * 8) * .4; lR = -lL; if (AN.cheer <= 0) AN.cheer = 0 }
  N.LegL.rotation.x = sm('lL', lL, k); N.LegR.rotation.x = sm('lR', lR, k);
  N.ArmL.rotation.x = sm('aLx', aLx, k); N.ArmR.rotation.x = sm('aRx', aRx, k); N.ArmL.rotation.z = sm('aLz', aLz, k); N.ArmR.rotation.z = sm('aRz', aRz, k);
  N.Head.rotation.y = sm('hy', headY, k * .5); N.Head.rotation.x = sm('hx', headX, k);
  N.BodyRoot.position.y = -1.3 + sm('bob', bob, k * 1.5);
  N.Torso.scale.y = 1 + Math.sin(t * 2.2) * .015;
  // squash & stretch spring
  AN.sqV += ((1 - AN.sq) * 260 - AN.sqV * 13) * dt; AN.sq += AN.sqV * dt; const sq = clamp(AN.sq, .6, 1.4); N.Rig.scale.set(1 / Math.sqrt(sq), sq, 1 / Math.sqrt(sq));
  // double-jump front flip, lean into speed, bank into turns
  let flipA = 0; if (AN.flip > 0) { AN.flip += dt / .55; flipA = Math.min(1, AN.flip) * PI * 2; if (AN.flip >= 1) AN.flip = 0 }
  if (!ride) { let dy = player.rotation.y - AN.yawPrev; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); AN.bank = lerp(AN.bank, clamp(-dy / Math.max(dt, .001) * .04 * amt, -.3, .3), k * .5) } AN.yawPrev = player.rotation.y;
  if (pose === 'fly') N.Rig.rotation.set(PI / 2, 0, 0);
  else if (!ride || ride.id !== 'a_slide') N.Rig.rotation.set(sm('lean', lean, k) + flipA, AN.cheer > 0 ? (AN.cheer * 5) % (PI * 2) : 0, AN.bank);
  // blinking + mouth
  AN.blinkT -= dt; if (AN.blinkT <= 0) { AN.blink = .14; AN.blinkT = 2 + Math.random() * 3.5 } if (AN.blink > 0) AN.blink -= dt;
  const ey = AN.blink > 0 || AN.sq < .8 ? .12 : 1; N.EyeL.scale.y = N.EyeR.scale.y = sm('eye', ey, .6);
  N.MouthO.visible = mouthO; N.Mouth.visible = !mouthO;
  // hat springs on landings; accessories react to motion
  const accY = (v.y - AN.prevVy) / Math.max(dt, .001); AN.prevVy = v.y;
  AN.hatV += (-AN.hat * 300 - AN.hatV * 16 - clamp(accY, -400, 400) * .012) * dt; AN.hat += AN.hatV * dt; N.HatAnchor.position.y = NODES.hatBase + clamp(AN.hat, -.05, .08);
  if (COS.hat) COS.hat.rotation.z = clamp(AN.hat * 2, -.15, .15);
  if (COS.prop) COS.prop.rotation.y += dt * (8 + sp * 3 + (air ? 25 : 0));
  if (COS.cape) COS.cape.rotation.x = sm('cape', .12 + sp * .07 + (air ? .5 : 0) + Math.sin(t * 7) * .05 * (sp > .5 ? 1 : .3), k * .6);
  if (COS.wings) COS.wings.forEach((w, i) => { w.rotation.y = (i ? -1 : 1) * (.35 + Math.sin(t * (air ? 22 : 6)) * (air ? .6 : .25)) });
  if (S.eq.color === 'c_rainbow') bodyMat.color.setHSL((t * .15) % 1, .85, .58);
  if (S.eq.color === 'c_galaxy') bodyMat.color.setHSL(.72 + .1 * Math.sin(t * .8), .7, .42 + .1 * Math.sin(t * 1.7));
  COS.flames.forEach((f, i) => { const g = (air ? 1.5 : .7) + Math.random() * .45; f.scale.set(1, g, 1) });
  if (COS.balloons) { COS.balloons.rotation.z = Math.sin(t * 1.3) * .1 + clamp(-v.x * .02, -.2, .2); COS.balloons.rotation.x = Math.sin(t * 1.1) * .08 + clamp(v.z * .02, -.2, .2) + (air ? -.15 : 0) }
  COS.ears.forEach((e, i) => { e.rotation.x = clamp(-AN.hat * 6, -.5, .5) + Math.sin(t * 2 + i) * .05 + (air ? .35 : 0) });
}

/* ================= rides ================= */
let ride = null, near = null, lastNear = null;
function doAction() { if (ride || isOpen() || !near || !PH.ground) return; if (near.id === 'school') { openLearn(); return } if (near.id === 'shelf') { openTrophies(); return } if (!owns(near.id)) { toast(`Win a quiz to unlock the ${ITEM[near.id].name}!`); openLearn(); return } startRide(near.id) }
function startRide(id) { sfx('click'); ride = { id, t: 0, k: -1, u: 0 }; if (id === 'a_coaster') sfx('whoosh', .6); if (starFor === id) { star.visible = false; starFor = null } $('#act').classList.add('hidden'); PH.vel.set(0, 0, 0) }
function endRide() { const st = ST[ride.id]; player.rotation.set(0, 0, 0); player.quaternion.setFromEuler(new THREE.Euler(0, 0, 0)); NODES.Rig.rotation.set(0, 0, 0); player.position.copy(st.exit); if (ride.id === 'a_swing') st.sw[0].p.rotation.x = 0; if (ride.id === 'a_seesaw') st.piv.rotation.z = 0; if (ride.id === 'a_tramp') st.mat.position.y = .84; if (ride.id === 'a_spring') { st.body.rotation.set(0, 0, 0); st.body.position.y = st.by } ride = null; lastNear = null; PH.ground = true; PH.vel.set(0, 0, 0); AN.sqV -= 3 }
const SLIDE = [[0, V(0, 0, -4.5), 'climb'], [1.6, V(0, 3.62, -3.35), 'climb'], [2.0, V(0, 3.62, -2.0), 'walk'], [2.15, V(0, 2.62, -1.1), 'sit'], [3.0, V(0, .08, 3.4), 'sit'], [3.3, V(0, -.42, 4.45), 'sit'], [3.6, V(0, 0, 5.6), 'walk']];
let tmpV = null;
function updRide(dt) {
  const r = ride, st = ST[r.id], t = (r.t += dt), P = player.position; let done = false, pose = 'sit';
  const env = Math.min(1, t / 1.6) * Math.min(1, Math.max(0, (7 - t) / 1.6));
  switch (r.id) {
    case 'a_tramp': { const per = .95, k = Math.floor(t / per), ph = (t % per) / per, peak = 2.8 + Math.min(k, 3) * .8; P.set(st.g.position.x, .86 + 4 * ph * (1 - ph) * peak, st.g.position.z); NODES.Rig.rotation.x = (k % 3 === 2) ? ph * PI * 2 : 0; if (k !== r.k) { r.k = k; SYN.boing(); AN.sqV -= 4 } st.mat.position.y = .84 - (ph < .12 ? (.12 - ph) * 2.5 : ph > .88 ? (ph - .88) * 2.5 : 0); P.y -= (.84 - st.mat.position.y); pose = 'bounce'; player.rotation.y = 0; done = t > per * 7; break }
    case 'a_swing': { const s = st.sw[0]; s.p.rotation.x = Math.sin(t * 2.4) * .95 * env; s.seat.getWorldPosition(P); P.y -= .82; player.rotation.set(s.p.rotation.x, 0, 0); done = t > 7; break }
    case 'a_merry': { const spd = t < 1.5 ? t * 2 : t > 6 ? Math.max(0, (7.5 - t)) * 2 : 3; st.rot.rotation.y += spd * dt; st.seat.getWorldPosition(P); P.y -= .9; player.rotation.set(0, st.rot.rotation.y + PI / 2, 0); pose = 'wee'; done = t > 7.5; break }
    case 'a_seesaw': { st.piv.rotation.z = Math.sin(t * 2.6) * .3 * env; st.seat.getWorldPosition(P); P.y -= .82; player.rotation.set(0, -PI / 2, 0); const k = Math.floor(t * 2.6 / PI); if (k !== r.k) { r.k = k; if (k % 2) SYN.quack() } done = t > 7; break }
    case 'a_slide': { let i = 0; while (i < SLIDE.length - 2 && t > SLIDE[i + 1][0]) i++; const a = SLIDE[i], b = SLIDE[i + 1]; let f = Math.min(1, (t - a[0]) / (b[0] - a[0])); if (i === 3) f = f * f; P.copy(a[1]).lerp(b[1], f).add(st.g.position); pose = a[2] === 'walk' ? 'stand' : a[2]; NODES.Rig.rotation.set(i === 3 || i === 4 ? .5 : 0, 0, 0); player.rotation.y = 0; if (i === 3 && !r.wh) { r.wh = 1; sfx('whoosh', .5) } done = t >= SLIDE[SLIDE.length - 1][0]; break }
    case 'a_ferris': {
      if (r.car == null) { let by = 1e9; st.cars.forEach((c, i) => { c.getWorldPosition(tmpV); if (tmpV.y < by) { by = tmpV.y; r.car = i } }); r.w0 = st.wheel.rotation.z }
      const dur = 16, f = clamp(t / dur, 0, 1), e = f < .5 ? 2 * f * f : 1 - Math.pow(-2 * f + 2, 2) / 2;
      st.wheel.rotation.z = r.w0 - PI * 2 * e; st.cars.forEach(c => c.rotation.z = -st.wheel.rotation.z);
      st.seats[r.car].getWorldPosition(P); P.y -= .82; player.rotation.set(0, 0, 0); done = t > dur + .3; break }
    case 'a_flyer': {
      const spd = t < 2.5 ? t / 2.5 * 2.2 : t > 9 ? Math.max(0, (11.5 - t) / 2.5) * 2.2 : 2.2; st.rot.rotation.y += spd * dt; st.hang.forEach(h => h.rotation.z = spd * .42);
      st.seat.getWorldPosition(P); st.seat.getWorldQuaternion(player.quaternion); player.rotateY(PI); P.y -= 1.05; pose = 'fly';
      if (!r.wh && t > 2) { r.wh = 1; sfx('whoosh', .5) } done = t > 11.5; break }
    case 'a_cups': {
      const spd = Math.min(1, t / 1.5) * Math.min(1, Math.max(0, (8 - t) / 1.5)); st.base.rotation.y += 1.1 * spd * dt; st.cups.forEach((c, i) => c.rotation.y += (i ? 1.6 : 3.4) * spd * dt);
      st.seat.getWorldPosition(P); P.y -= .85; st.cups[0].getWorldQuaternion(player.quaternion); pose = t > 1 && t < 7 ? 'wee' : 'sit'; if (pose === 'wee') P.y -= .05; done = t > 8; break }
    case 'a_spring': {
      const e2 = Math.min(1, t / 1) * Math.min(1, Math.max(0, (6.5 - t) / 1)); st.body.rotation.x = Math.sin(t * 5) * .32 * e2; st.body.rotation.z = Math.sin(t * 3.3) * .12 * e2; st.body.position.y = st.by + Math.abs(Math.sin(t * 5)) * .1 * e2;
      const k = Math.floor(t * 5 / PI); if (k !== r.k) { r.k = k; if (e2 > .3) SYN.boing() }
      st.seat.getWorldPosition(P); P.y -= .85; st.seat.getWorldQuaternion(player.quaternion); done = t > 6.5; break }
    case 'a_zip': {
      const cy = x => 8.25 + (x + 7) * (4.3 - 8.25) / 14, face = st.yaw + PI / 2;
      if (!r.ph) { r.ph = 'climb'; r.t0 = 0 }
      const lt = t - r.t0; let loc;
      if (r.ph === 'climb') { loc = V(-8.3, Math.min(1, lt / 1.6) * 4.85, 0); pose = 'climb'; if (lt >= 1.6) { r.ph = 'walk'; r.t0 = t } }
      else if (r.ph === 'walk') { loc = V(lerp(-8.3, -6.6, Math.min(1, lt / .4)), 4.93, 0); pose = 'stand'; if (lt >= .4) { r.ph = 'zip'; r.t0 = t; r.x = st.tx0; r.v = 0; sfx('whoosh', .6) } }
      else if (r.ph === 'zip') { r.v = Math.min(9, r.v + dt * 5); r.x = Math.min(6.5, r.x + r.v * dt); st.trolley.position.x = r.x; st.trolley.position.y = cy(r.x); loc = V(r.x, cy(r.x) - 3.2, 0); pose = 'hang'; if (r.x >= 6.5) { r.ph = 'bounce'; r.t0 = t } }
      else if (r.ph === 'bounce') { const b = Math.sin(lt * 14) * .25 * Math.max(0, 1 - lt / .6); st.trolley.position.x = 6.5 + b; loc = V(6.5 + b, cy(6.5) - 3.2, 0); pose = 'hang'; if (lt >= .6) { r.ph = 'drop'; r.t0 = t } }
      else { const f2 = Math.min(1, lt / .5); loc = V(lerp(6.5, 8.8, f2), lerp(cy(6.5) - 3.2, 0, f2), 0); pose = 'stand'; if (lt >= .5) done = true }
      P.copy(st.L(loc)); player.rotation.set(0, face, 0); break }
    case 'a_bars': {
      const face = st.yaw + PI / 2; let loc;
      if (t < 1) { loc = V(lerp(-4.3, -3.75, t), t * .35, 0); pose = 'climb' }
      else if (t < 7) { const f2 = (t - 1) / 6; loc = V(lerp(-3.0, 3.0, f2), .33 + Math.abs(Math.sin(f2 * PI * 11)) * .06, 0); pose = 'monkey' }
      else { const f2 = Math.min(1, (t - 7) / .5); loc = V(lerp(3.0, 4.4, f2), .33 * (1 - f2), 0); pose = 'stand'; done = t > 7.5 }
      P.copy(st.L(loc)); player.rotation.set(0, face, 0); break }
    case 'a_coaster': { const p = CO.curve.getPointAt(r.u), v = 6 + 2.6 * (6.8 - p.y); r.u += v * dt / CO.len; if (r.u >= 1) { r.u = 0; done = true } placeCart(r.u); P.copy(CO.cart.position); P.y -= .5; player.quaternion.copy(CO.cart.quaternion); pose = 'wee'; break }
  }
  if (done) { endRide(); return 'stand' }
  return pose;
}

/* ================= loop ================= */
let last = performance.now();
const camFocus = ok3d ? V(0, 1.4, 7) : null; if (ok3d) tmpV = V();
function resize() { if (!ok3d) return; const w = innerWidth, h = innerHeight; renderer.setSize(w, h, false); if (camera) { camera.aspect = w / h; camera.updateProjectionMatrix() } }
addEventListener('resize', resize);
let acc = 0;
function frame(now) {
  requestAnimationFrame(frame); const dt = Math.min(.05, (now - last) / 1000); last = now; if (!GL) return;
  let pose = 'stand';
  if (!ride) {
    acc += dt; while (acc >= 1 / 120) { physStep(1 / 120); acc -= 1 / 120 }
    const v = PH.vel, sp = Math.hypot(v.x, v.z);
    if (sp > .4 && AN.cheer <= 0) { const ty = Math.atan2(v.x, v.z); let d = ty - player.rotation.y; d = Math.atan2(Math.sin(d), Math.cos(d)); player.rotation.y += d * Math.min(1, dt * 12) }
    const P = player.position; near = null; let bd = 1e9;
    if (PH.ground) for (const s of SPOTS) { const d = Math.hypot(P.x - s.p.x, P.z - s.p.z); if (d < s.r && d < bd) { bd = d; near = s } }
    if (near !== lastNear) { lastNear = near; const b = $('#act'); if (!near) b.classList.add('hidden'); else { b.classList.remove('hidden'); const it = ITEM[near.id]; if (near.label) { b.classList.remove('lock'); b.textContent = near.label } else if (owns(near.id)) { b.classList.remove('lock'); b.textContent = '▶ ' + it.verb } else { b.classList.add('lock'); b.textContent = '🔒 ' + it.name + ' — win a quiz!' } } }
  } else pose = updRide(dt);
  animate(dt, pose);
  updPuffs(dt);
  // world life
  const t = AN.t;
  if (ST.a_swing && !(ride && ride.id === 'a_swing')) ST.a_swing.sw[0].p.rotation.x *= .95;
  if (ST.a_swing) ST.a_swing.sw[1].p.rotation.x = Math.sin(t * 1.6) * .18;
  if (ST.a_seesaw) ST.a_seesaw.duck.position.y = .55 + Math.abs(Math.sin(t * 3)) * .08;
  const riding = id => ride && ride.id === id;
  if (ST.a_ferris) { if (!riding('a_ferris') && owns('a_ferris')) ST.a_ferris.wheel.rotation.z -= dt * .1; ST.a_ferris.cars.forEach(c => c.rotation.z = -ST.a_ferris.wheel.rotation.z) }
  if (ST.a_flyer && !riding('a_flyer') && owns('a_flyer')) { ST.a_flyer.rot.rotation.y += dt * .3; ST.a_flyer.hang.forEach(h => h.rotation.z += (.12 - h.rotation.z) * dt * 2) }
  AN.cupsW = (!riding('a_cups') && owns('a_cups')) ? .25 : 0; if (ST.a_cups) { ST.a_cups.base.rotation.y += AN.cupsW * dt; if (AN.cupsW) ST.a_cups.cups.forEach((c, i) => c.rotation.y += (.4 + i * .15) * dt) }
  if (ST.a_zip && !riding('a_zip')) { const tr = ST.a_zip.trolley; tr.position.x += (ST.a_zip.tx0 - tr.position.x) * dt * .8; tr.position.y = 8.25 + (tr.position.x + 7) * (4.3 - 8.25) / 14 }
  if (ST.a_spring && !riding('a_spring')) ST.a_spring.body.rotation.x = Math.sin(t * 1.5) * .03;
  if (SHELF) SHELF.slots.forEach((s, k) => { if (s.userData.tro) s.userData.tro.rotation.y = Math.sin(t * .8 + k) * .5 });
  AN.merryW = (!(ride && ride.id === 'a_merry') && owns('a_merry')) ? .3 : 0; if (ST.a_merry) ST.a_merry.rot.rotation.y += AN.merryW * dt;
  if (AN.trampHit > 0) { AN.trampHit -= dt * 4; ST.a_tramp.mat.position.y = .84 - Math.max(0, AN.trampHit) * .25 }
  DECOR.clouds.forEach((c, i) => { c.position.x += dt * (.6 + i * .05); if (c.position.x > 80) c.position.x = -80 });
  DECOR.trees.forEach(tr => { tr.n.rotation.z = Math.sin(t * 1.1 + tr.ph) * .025; tr.n.rotation.x = Math.cos(t * .9 + tr.ph) * .02 });
  DECOR.bflies.forEach(b => { const a = t * b.sp + b.ph; b.n.position.set(b.c.x + Math.sin(a) * 3 + Math.sin(a * 2.3) * 1, 1.2 + Math.sin(a * 3.1) * .5 + .6, b.c.z + Math.cos(a * .8) * 3); b.n.rotation.y = Math.atan2(Math.cos(a), -Math.sin(a * .8) * .8); const f = Math.sin(t * 24 + b.ph) * 1.1; if (b.wl) b.wl.rotation.y = f; if (b.wr) b.wr.rotation.y = -f });
  if (NODES.qmark) { NODES.qmark.rotation.y += dt * 1.4; NODES.qmark.position.y = 8 + Math.sin(t * 2) * .3 }
  if (NODES.bell) { if (AN.bell > 0) { AN.bell -= dt; NODES.bell.rotation.x = Math.sin(AN.bell * 18) * .5 * Math.min(1, AN.bell) } else NODES.bell.rotation.x = 0 }
  if (star.visible) { star.rotation.y += dt * 3; star.position.y = 6 + Math.sin(t * 3) * .4 }
  // camera: smooth follow with a little look-ahead; softer vertical follow while jumping
  const P = player.position, tall = camera.aspect < 1, off = tall ? V(0, 12.5, 16.5) : V(0, 9.5, 13.5);
  const look = V(P.x + PH.vel.x * .18, 0, P.z + PH.vel.z * .18);
  const fy = ride ? P.y + 1.4 : (PH.ground ? P.y + 1.4 : lerp(camFocus.y, P.y + 1.4, .3));
  camFocus.x += (look.x - camFocus.x) * (1 - Math.exp(-dt * 6)); camFocus.z += (look.z - camFocus.z) * (1 - Math.exp(-dt * 6)); camFocus.y += (fy - camFocus.y) * (1 - Math.exp(-dt * (PH.ground || ride ? 6 : 2.5)));
  if (ride && ride.id === 'a_coaster') off.y = Math.max(off.y, 9);
  camera.position.lerp(camFocus.clone().add(off), 1 - Math.exp(-dt * 5)); camera.lookAt(camFocus);
  renderer.render(scene, camera);
}

/* ================= boot ================= */
function setLoad(f, label) { $('#load i').style.width = Math.round(f * 100) + '%'; if (label) $('#go').textContent = label }
async function boot() {
  try {
    const [q, voice, audio, coaster] = await Promise.all([getJSON('data/questions.json'), getJSON('data/voice.json').catch(() => null), getJSON('data/audio.json').catch(() => null), getJSON('data/coaster.json')]);
    Object.assign(DATA, { q, voice, audio, coaster });
  } catch (e) { $('#err').textContent = 'Could not load the game files. If you opened index.html straight from a folder, run a small web server instead (see README).'; return }
  if (!ok3d) { $('#go').disabled = false; $('#go').textContent = "Let's Go!"; return }
  new THREE.GLTFLoader().load('assets/models/smartypark.gltf.json', g => {
    GL = g.scene; buildWorld(); applyCos(); refreshLocks(); resize(); camera.position.set(0, 10, 21); updHUD();
    setLoad(1, "Let's Go!"); $('#go').disabled = false;
  }, p => { if (p.total) setLoad(p.loaded / p.total * .95, 'Loading park… ' + Math.round(p.loaded / p.total * 100) + '%') },
    e => { $('#err').textContent = 'The 3D park could not load. Check the connection and reload.'; $('#go').disabled = false; $('#go').textContent = "Let's Go!" });
}
updHUD(); requestAnimationFrame(frame); boot();
if (/[?&]debug\b/.test(location.search)) window.__sp = { player, PH, ST, AN, IN, keys, startRide, get ride() { return ride }, get near() { return near } };
$('#go').addEventListener('click', () => { ac(); sfx('win'); $('#title').style.display = 'none'; musicOn(MUS.on); toast('Walk to the schoolhouse to learn & win! 🏫'); loadBuf('assets/audio/sfx.mp3').catch(() => { }) });
})();
