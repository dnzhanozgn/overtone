'use strict';

const one = (query) => document.querySelector(query);
const all = (query) => document.querySelectorAll(query);
// index.html asks for the files with ?v=…, so a new page never runs with old cached files.
const version = new URL(document.currentScript.src).search;
const motion = matchMedia('(prefers-reduced-motion: reduce)');

// The page remains usable even when the intro is skipped or JavaScript is disabled.
const hello = one('#hello');
const skipEvents = ['wheel', 'pointerdown', 'touchstart', 'keydown', 'scroll', 'click'];
function finishIntro() {
  hello.hidden = true;
  skipEvents.forEach(event => window.removeEventListener(event, finishIntro));
}
if (!motion.matches && !location.hash && !window.scrollY && !document.hidden) {
  hello.hidden = false;
  skipEvents.forEach(event => window.addEventListener(event, finishIntro, { passive: true }));
  setTimeout(finishIntro, 2400);
}

// The English text is already in the HTML and is the key for every other language.
// A language file is loaded only when it is needed, from this site.
const picker = one('.languages select');
const languages = [...picker.options].map(option => option.value);
const texts = { en: {} };
const titleEN = document.title;
const description = one('meta[name="description"]');
const descriptionEN = description.content;
const guide = one('#guide');
const guideEN = guide.href;
const updates = [];
for (const [selector, attr] of [['[data-t]',''], ['[data-t-label]','aria-label'], ['[data-t-alt]','alt']]) {
  all(selector).forEach(node => {
    const en = attr ? node.getAttribute(attr) : node.textContent;
    updates.push(text => {
      const copy = text[en] || en;
      if (attr) node.setAttribute(attr, copy);
      else node.textContent = copy;
    });
  });
}
let wanted = 'en';
function showLanguage(lang) {
  const text = texts[lang];
  document.documentElement.lang = lang;
  updates.forEach(update => update(text));
  document.title = text[titleEN] || titleEN;
  description.content = text[descriptionEN] || descriptionEN;
  guide.href = guideEN + (lang === 'tr' ? '#türkçe' : '');
  picker.value = lang;
  one('.languages span').textContent = lang.slice(0, 2).toUpperCase();
}
// Called by the files in lang/.
window.overtoneText = (lang, text) => {
  texts[lang] = text;
  if (lang === wanted) showLanguage(lang);
};
function setLanguage(lang) {
  wanted = lang;
  if (texts[lang]) return showLanguage(lang);
  const script = document.createElement('script');
  script.src = './lang/' + lang + '.js' + version;
  script.onerror = () => {
    script.remove();
    if (lang === wanted) picker.value = wanted = document.documentElement.lang;
  };
  document.head.append(script);
}
// The address decides first, then the browser's own languages.
function firstLanguage() {
  const asked = new URLSearchParams(location.search).get('lang');
  if (languages.includes(asked)) return asked;
  for (const tag of navigator.languages || []) {
    if (/^zh-(tw|hk|mo|hant)/i.test(tag)) continue;
    const match = languages.find(lang => lang.slice(0, 2) === tag.slice(0, 2).toLowerCase());
    if (match) return match;
  }
  return 'en';
}
picker.value = 'en';
const first = firstLanguage();
if (first !== 'en') setLanguage(first);
picker.addEventListener('change', () => {
  const lang = picker.value;
  setLanguage(lang);
  const url = new URL(location.href);
  url.searchParams.set('lang', lang);
  // File URLs can disallow changing the query string. Translation still works.
  if (location.protocol !== 'file:') history.replaceState(null, '', url);
});

const menu = one('.menu');
const nav = one('#navigation');
function showMenu(open) {
  menu.setAttribute('aria-expanded', open);
  nav.classList.toggle('open', open);
  if (open) nav.querySelector('a').focus({ preventScroll: true });
}
menu.addEventListener('click', () => showMenu(!nav.classList.contains('open')));
document.addEventListener('click', event => {
  if (!menu.contains(event.target)) showMenu(false);
});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && nav.classList.contains('open')) {
    showMenu(false);
    menu.focus();
  }
});
document.addEventListener('focusin', event => {
  if (!nav.contains(event.target) && !menu.contains(event.target)) showMenu(false);
});
matchMedia('(max-width: 56rem)').addEventListener('change', () => showMenu(false));

// A single coloured divider with hairline echoes. Draw once, without a render loop.
function drawWave() {
  const signal = one('#signal');
  const base = signal.getAttribute('d');
  const first = base.match(/-?\d+/g).map(Number);
  const last = [-5,54, 130,252,240,211,350,150, 470,84,565,191,720,185, 900,178,961,211,1098,175, 1235,139,1312,-2,1445,100];
  const fragment = document.createDocumentFragment();
  const svg = (tag, attrs) => {
    const node = document.createElementNS('http://www.w3.org/2000/svg', tag);
    for (const [k,v] of Object.entries(attrs)) node.setAttribute(k, v);
    fragment.append(node);
  };
  for (let i = 1; i <= 34; i++) {
    const t = i/34;
    let j = 0;
    const d = base.replace(/-?\d+/g, () => {
      const k = j++;
      const bend = k % 2 ? 23 * Math.sin(k * .76) * Math.sin(Math.PI*t) : 0;
      return (first[k]*(1-t) + last[k]*t + bend).toFixed(1);
    });
    svg('path', { d, opacity: (.09 + .16*(1-t)**2).toFixed(3), 'vector-effect':'non-scaling-stroke' });
  }
  one('#threads').append(fragment);
  let seed = 401;
  const random = () => (seed = seed*16807 % 2147483647)/2147483647;
  const length = signal.getTotalLength();
  for (let i=0; i<115; i++) {
    const {x,y} = signal.getPointAtLength(random()*length);
    if (x>635 && x<805) continue;
    const dy = (random()-.5)*115*random();
    svg('circle', {cx:x.toFixed(1), cy:(y+dy).toFixed(1), r:i%9 ? .95 : 1.55, opacity:(.15+random()*.55).toFixed(2)});
  }
  one('#specks').append(fragment);
}
drawWave();

// The example conversation. Everything is in the HTML; this only switches and plays it.
const demo = one('.demo');
const scenes = [...all('.scene')];
function replay() {
  demo.classList.remove('talk');
  void demo.offsetWidth;
  demo.classList.add('talk');
}
const asks = [...all('[data-ask]')];
function show(button) {
  asks.forEach(b => b.setAttribute('aria-pressed', b === button));
  scenes.forEach(scene => {
    const on = scene.dataset.scene === button.dataset.ask;
    scene.classList.toggle('on', on);
    scene.inert = !on;
    if (on && scene.dataset.state) scene.dataset.state = 'ready';
  });
  replay();
}
asks.forEach(button => button.addEventListener('click', () => { hush(); show(button); }));
scenes.forEach(scene => scene.addEventListener('click', event => {
  const action = event.target.dataset.do;
  if (action) hush();
  if (action === 'apply' && scene.dataset.state !== 'applying') {
    scene.dataset.state = 'applying';
    setTimeout(() => {
      if (scene.dataset.state !== 'applying') return;
      scene.dataset.state = 'applied';
      if (document.activeElement === event.target) scene.querySelector('[data-do=undo]').focus({ preventScroll: true });
    }, motion.matches ? 0 : 1150);
  }
  if (action === 'undo') {
    const focused = document.activeElement === event.target;
    scene.dataset.state = 'undone';
    if (focused) scene.querySelector('[data-do=apply]').focus({ preventScroll: true });
  }
}));

// Talking, played out with the example's own words. The visitor's microphone is never used.
const composer = one('.composer');
const [listening, example] = all('.hears b');
let voiceTimer = 0, finishVoice = null;
function hush() {
  clearTimeout(voiceTimer);
  finishVoice = null;
  delete composer.dataset.voice;
  listening.hidden = true;
  example.textContent = '';
}
// What someone would say next: approve the open plan, take it back, or ask for something else.
function nextWords() {
  const scene = one('.scene.on');
  const press = name => { const button = scene.querySelector(`[data-do=${name}]`); return [button, () => button.click()]; };
  if (scene.dataset.state === 'ready') return press('apply');
  if (scene.dataset.state === 'applied') return press('undo');
  const next = asks[(scenes.indexOf(scene) + 1) % asks.length];
  return [one(`[data-scene=${next.dataset.ask}] .bubble`), () => show(next)];
}
one('.speak').addEventListener('click', () => {
  if (finishVoice) return finishVoice();
  if (composer.dataset.voice || one('.scene.on').dataset.state === 'applying') return;
  composer.dataset.voice = 'listening';
  listening.hidden = false;
  finishVoice = () => {
    clearTimeout(voiceTimer);
    finishVoice = null;
    const [words, act] = nextWords();
    composer.dataset.voice = 'heard';
    listening.hidden = true;
    example.textContent = words.textContent;
    voiceTimer = setTimeout(() => { hush(); act(); }, 1100);
  };
  voiceTimer = setTimeout(() => finishVoice(), 1700);
});

// Before and after, drawn at the same loudness.
{
  const ab = one('.ab');
  const count = 34;
  for (let i = 0; i < count; i++) {
    const bar = document.createElement('i');
    const beat = i % 8 < 2 ? 1 : .62;
    const t = i / (count - 1);
    bar.style.cssText = '--a:' + (.34 + .34*Math.abs(Math.sin(i*1.9)) + .1*Math.sin(i*.7)).toFixed(2)
      + ';--b:' + (beat * (.58 + .34*Math.abs(Math.sin(i*2.3)))).toFixed(2)
      + ';--o:' + Math.round(100*Math.max(0, 1-2*t)) + '%;--p:' + Math.round(100*Math.min(1, 2-2*t)) + '%';
    ab.firstElementChild.append(bar);
  }
  all('[data-ab]').forEach(button => button.addEventListener('click', () => {
    all('[data-ab]').forEach(b => b.setAttribute('aria-pressed', b === button));
    ab.classList.toggle('b', button.dataset.ab === 'b');
  }));
}
all('.tile').forEach(tile => tile.addEventListener('pointermove', event => {
  const box = tile.getBoundingClientRect();
  tile.style.setProperty('--x', event.clientX - box.left + 'px');
  tile.style.setProperty('--y', event.clientY - box.top + 'px');
}));

// Mono. The drawings are never changed: these are the cat's own eye frames and poses.
const pointer = { x: null, y: 0, at: performance.now() };
const awake = () => { pointer.at = performance.now(); };
addEventListener('pointermove', event => {
  awake();
  if (event.pointerType === 'mouse') { pointer.x = event.clientX; pointer.y = event.clientY; }
}, { passive: true });
['scroll', 'keydown', 'pointerdown'].forEach(event => addEventListener(event, awake, { passive: true }));
const wait = ms => new Promise(done => setTimeout(done, ms));
function bringToLife(seat) {
  const eyes = seat.querySelector('.eyes');
  const cat = { visible: false, petted: false, busy: false };
  let asleep = false, nextBlink = performance.now() + 2500, zzz = null;
  const look = name => { if (name) eyes.dataset.look = name; else delete eyes.dataset.look; };
  async function through(middle, ms) {
    cat.busy = true;
    look('half'); await wait(55);
    look(middle); await wait(ms);
    look('half'); await wait(55);
    look(''); cat.busy = false;
  }
  function wake() {
    asleep = false;
    if (zzz) zzz.remove();
    zzz = null;
  }
  async function sleep() {
    asleep = true;
    look('half'); await wait(900);
    if (!asleep) return;
    look('closed');
    zzz = document.createElement('span');
    zzz.className = 'zzz';
    zzz.textContent = 'z';
    zzz.setAttribute('aria-hidden', 'true');
    zzz.animate([{ opacity: 0, transform: 'translate(0,12px) scale(.7)' }, { opacity: .8, offset: .4 }, { opacity: 0, transform: 'translate(16px,-26px) scale(1.25)' }], { duration: 2800, iterations: Infinity });
    seat.append(zzz);
  }
  setInterval(() => {
    if (!cat.visible || motion.matches || document.hidden) return;
    const now = performance.now();
    if (now - pointer.at > 20000) { if (!asleep && !cat.busy) sleep(); return; }
    if (asleep) { wake(); through('closed', 60); return; }
    if (cat.busy) return;
    if (cat.petted) { look('closed'); return; }
    if (now > nextBlink) { nextBlink = now + 2600 + 3800*Math.random(); through('closed', 85); return; }
    const box = seat.getBoundingClientRect();
    const dx = pointer.x === null ? 0 : (pointer.x - box.left - box.width/2) / box.width;
    look(Math.abs(dx) < .55 || Math.abs(pointer.y - box.top) > 900 ? '' : dx < 0 ? 'left' : 'right');
  }, 90);
  if ('IntersectionObserver' in window) new IntersectionObserver(([entry]) => { cat.visible = entry.isIntersecting; }).observe(seat);
  return cat;
}
bringToLife(one('.mono-link .seat'));

const floor = one('.floor');
const cat = one('.cat');
const ring = one('.ring');
const play = one('.play');
const sound = one('.sound');
const mono = bringToLife(cat.querySelector('.seat'));
let bpm = 104, playing = false, start = 0, step = -1, heard = -1, audio = null, noise = null, greeting = 0;
// Columns and rows of the pose sheet.
function pose(col, row) {
  cat.style.setProperty('--col', col);
  cat.style.setProperty('--row', row);
  cat.classList.add('up');
}
function bounce() {
  if (motion.matches) return;
  ring.animate([{ opacity: .75, transform: 'scale(.72)' }, { opacity: 0, transform: 'scale(1.25)' }], { duration: 620, easing: 'cubic-bezier(.2,.7,.3,1)' });
}
function note() {
  if (motion.matches) return;
  const mark = document.createElement('span');
  mark.className = 'note';
  mark.textContent = Math.random() < .5 ? '♪' : '♫';
  mark.setAttribute('aria-hidden', 'true');
  floor.append(mark);
  const side = Math.random() < .5 ? -1 : 1;
  const x = side * (70 + 60*Math.random());
  mark.animate([
    { opacity: 0, transform: `translate(${x*.7}px,20px) rotate(${-8*side}deg) scale(.7)` },
    { opacity: 1, offset: .25 },
    { opacity: 0, transform: `translate(${x*1.25}px,-95px) rotate(${14*side}deg) scale(1.1)` }
  ], { duration: 1900, easing: 'ease-out' }).onfinish = () => mark.remove();
}
function hit(kind, at) {
  const gain = audio.createGain();
  gain.connect(audio.destination);
  if (kind === 'kick') {
    const tone = audio.createOscillator();
    tone.frequency.setValueAtTime(150, at);
    tone.frequency.exponentialRampToValueAtTime(46, at + .11);
    gain.gain.setValueAtTime(.5, at);
    gain.gain.exponentialRampToValueAtTime(.001, at + .3);
    tone.connect(gain); tone.start(at); tone.stop(at + .32);
    return;
  }
  const burst = audio.createBufferSource(), filter = audio.createBiquadFilter();
  burst.buffer = noise;
  filter.type = kind === 'hat' ? 'highpass' : 'bandpass';
  filter.frequency.value = kind === 'hat' ? 8200 : 1700;
  gain.gain.setValueAtTime(kind === 'hat' ? .07 : .22, at);
  gain.gain.exponentialRampToValueAtTime(.001, at + (kind === 'hat' ? .05 : .16));
  burst.connect(filter).connect(gain); burst.start(at); burst.stop(at + .2);
}
// One step is half a beat. Mono dips on the beat and steps aside between beats.
function frame(now) {
  if (!playing) return;
  const length = 30000 / bpm;
  const current = Math.floor((now - start) / length);
  if (current !== step && current >= 0) {
    step = current;
    const k = step % 4;
    pose(k === 1 ? 0 : k === 3 ? 2 : 1, 0);
    if (step % 2 === 0) bounce();
    if (step % 4 === 1) note();
  }
  if (audio && audio.state === 'running' && sound.getAttribute('aria-pressed') === 'true') {
    while (start + (heard + 1)*length < now + 110) {
      heard++;
      const wait = start + heard*length - now;
      if (wait < -20) continue;
      const at = audio.currentTime + Math.max(0, wait)/1000, k = heard % 8;
      const four = bpm > 112 && bpm < 150;
      if (four ? k % 2 === 0 : k === 0 || k === 5) hit('kick', at);
      if (k === 2 || k === 6) hit('clap', at);
      if (!four || k % 2) hit('hat', at);
    }
  }
  requestAnimationFrame(frame);
}
function dance(enabled, from = performance.now()) {
  enabled = enabled && !motion.matches;
  clearTimeout(greeting);
  start = from; step = heard = -1;
  play.setAttribute('aria-pressed', enabled);
  floor.classList.toggle('playing', enabled);
  if (enabled && !playing) { playing = true; requestAnimationFrame(frame); }
  playing = enabled;
  if (!enabled) cat.classList.remove('up');
}
const styles = [[72,'Ambient'],[84,'Dub'],[100,'Hip-hop'],[114,'Pop'],[129,'House'],[139,'Techno'],[149,'Trance'],[161,'Trap'],[Infinity,'Drum & bass']];
function setTempo(value) {
  bpm = Math.min(200, Math.max(50, Math.round(value)));
  one('.readout output').textContent = bpm;
  one('.readout b').textContent = styles.find(([limit]) => bpm < limit)[1];
}
let taps = [];
function tap() {
  const now = performance.now();
  const last = taps[taps.length - 1];
  if (last && now - last < 200) return;
  if (last && now - last > 2000) taps = [];
  taps = [...taps, now].slice(-7);
  bounce();
  if (taps.length > 1) {
    setTempo(60000 * (taps.length - 1) / (now - taps[0]));
    dance(true, now);
  } else if (!playing) pose(1, 0);
}
one('.tap').addEventListener('pointerdown', event => { if (event.button === 0) tap(); });
// Keyboards and assistive technology send a click without a pointer.
one('.tap').addEventListener('click', event => { if (!event.detail) tap(); });
play.addEventListener('click', () => dance(!playing));
sound.addEventListener('click', () => {
  const on = sound.getAttribute('aria-pressed') !== 'true';
  sound.setAttribute('aria-pressed', on);
  if (!on) return;
  if (!audio) {
    audio = new AudioContext();
    noise = audio.createBuffer(1, audio.sampleRate * .2, audio.sampleRate);
    const data = noise.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random()*2 - 1;
  }
  audio.resume();
  dance(true);
});
cat.addEventListener('pointerenter', event => { if (event.pointerType === 'mouse') mono.petted = true; });
cat.addEventListener('pointerleave', () => { mono.petted = false; });
cat.addEventListener('click', () => {
  if (playing || motion.matches) return note();
  pose(2, 1);
  note(); setTimeout(note, 220);
  clearTimeout(greeting);
  greeting = setTimeout(() => { if (!playing) cat.classList.remove('up'); }, 1300);
});
document.addEventListener('visibilitychange', () => { if (document.hidden && playing) dance(false); });
if ('IntersectionObserver' in window) new IntersectionObserver(([entry]) => { if (!entry.isIntersecting && playing) dance(false); }).observe(floor);

if (!motion.matches && 'IntersectionObserver' in window) {
  const reveal = new IntersectionObserver(entries => {
    entries.forEach(({target, isIntersecting}) => {
      if (isIntersecting) {
        target.classList.remove('pending');
        if (target === demo) replay();
        reveal.unobserve(target);
      }
    });
  }, { rootMargin: '0px 0px -8% 0px' });
  all('.reveal').forEach(section => {
    if (section.getBoundingClientRect().top > innerHeight) {
      section.classList.add('pending');
      reveal.observe(section);
    }
  });
}
motion.addEventListener('change', () => {
  finishIntro();
  dance(false);
  all('.pending').forEach(section => section.classList.remove('pending'));
});
