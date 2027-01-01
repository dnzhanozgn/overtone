'use strict';

const one = (query) => document.querySelector(query);
const all = (query) => document.querySelectorAll(query);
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
  script.src = './lang/' + lang + '.js';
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

const dancer = one('.dancer');
const play = one('.play');
function dance(enabled) {
  dancer.classList.toggle('playing', enabled);
  play.setAttribute('aria-pressed', enabled);
}
play.addEventListener('click', () => dance(!dancer.classList.contains('playing')));
all('[data-bpm]').forEach(button => button.addEventListener('click', () => {
  all('[data-bpm]').forEach(b => b.setAttribute('aria-pressed', b === button));
  dancer.style.setProperty('--period', (120 / Number(button.dataset.bpm)) + 's');
  dance(true);
}));
if (!motion.matches && 'IntersectionObserver' in window) {
  const reveal = new IntersectionObserver(entries => {
    entries.forEach(({target, isIntersecting}) => {
      if (isIntersecting) {
        target.classList.remove('pending');
        reveal.unobserve(target);
      }
    });
  }, { rootMargin: '0px 0px 4% 0px' });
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
