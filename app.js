const $ = id => document.getElementById(id);
const form = $('form');
const view = $('view');
const fixed = view.dataset.target;
const COLORS = {
  yellow: { label: 'Yellow', bg: '#f9d423', fg: '#17150a', tile: '#17150a', tfg: '#f9d423' },
  ink: { label: 'Ink', bg: '#111214', fg: '#f4f5f6', tile: '#2a2c31', tfg: '#ffffff' },
  signal: { label: 'Orange', bg: '#ff5a24', fg: '#170d08', tile: '#170d08', tfg: '#ffffff' },
  cobalt: { label: 'Cobalt', bg: '#1f3bff', fg: '#ffffff', tile: '#ffffff', tfg: '#1730db' },
  white: { label: 'White', bg: '#ffffff', fg: '#111214', tile: '#111214', tfg: '#ffffff' }
};
// Sends nothing off the live site, where analytics.js does not start PostHog.
function track(event, extra) {
  const about = current && !view.hidden ? { name: current.name, target: current.target, source: fixed ? 'event page' : 'custom', color, stream: isStream(), days_left: Math.ceil((new Date(current.target) - Date.now()) / 86400000) } : {};
  window.posthog?.capture?.(event, { ...about, ...extra });
}
// #stream=1 fills the screen with only the title, clock and logo, for OBS and other streaming apps.
const isStream = () => new URLSearchParams(location.hash.slice(1)).get('stream') === '1';
function setStream(on) {
  const p = new URLSearchParams(location.hash.slice(1));
  if (on) p.set('stream', '1'); else p.delete('stream');
  return location.pathname + location.search + (p.size ? '#' + p : '');
}
let timer;
let current;
let viewed;
let color = 'yellow';

// cdParts and cdEmbed are also copied, as source, into the embed code. Keep them self-contained.
function cdParts(target, now) {
  const gap = target - now;
  const past = gap <= 0;
  const s = past ? Math.floor(-gap / 1000) : Math.ceil(gap / 1000);
  const unit = (n, name) => ({ text: String(n).padStart(2, '0'), label: n === 1 ? name : name + 's' });
  return { past, units: [unit(Math.floor(s / 86400), 'day'), unit(Math.floor(s / 3600) % 24, 'hour'), unit(Math.floor(s / 60) % 60, 'minute'), unit(s % 60, 'second')] };
}
function cdEmbed(box, o) {
  const [h, row, foot] = ['div', 'div', 'div'].map(t => document.createElement(t));
  box.style.cssText = 'box-sizing:border-box;padding:32px;border-radius:20px;font-family:Archivo,Helvetica,Arial,sans-serif;background:' + o.bg + ';color:' + o.fg;
  h.style.cssText = 'font-size:clamp(26px,5vw,44px);line-height:1.1;font-weight:700;overflow-wrap:anywhere';
  row.style.cssText = 'display:flex;flex-wrap:wrap;gap:20px;margin:28px 0 20px';
  const link = box.querySelector('a');
  const last = document.createElement('div');
  last.style.cssText = 'display:flex;justify-content:space-between;align-items:center;gap:16px;font-size:16px';
  link.style.cssText = 'flex:none;display:block;color:inherit;line-height:0';
  h.textContent = o.name;
  last.append(foot, link);
  box.append(h, row, last);
  const t = new Date(o.target);
  function tick() {
    const p = cdParts(t.getTime(), Date.now());
    row.innerHTML = p.units.map(u => {
      const n = u.text.length;
      const digits = [...u.text].map(ch => '<svg viewBox="0 0 50 70" style="display:block;flex:1 1 0;min-width:0;max-width:76px"><rect width="50" height="70" rx="6" fill="' + o.tile + '"/><text x="25" y="56" text-anchor="middle" font-size="56" font-weight="700" fill="' + o.tfg + '">' + ch + '</text><path d="M0 35H50" stroke="' + o.bg + '"/></svg>').join('');
      return '<div style="flex:' + n + ' 1 ' + n * 40 + 'px;max-width:' + n * 82 + 'px"><div style="display:flex;gap:6px">' + digits + '</div><div style="margin-top:10px;font-size:15px;font-weight:600">' + u.label + '</div></div>';
    }).join('');
    foot.textContent = (p.past ? 'Since ' : 'Until ') + t.toLocaleString('en-US', o.day ? { dateStyle: 'full' } : { dateStyle: 'full', timeStyle: 'short' });
    setTimeout(tick, 1000 - Date.now() % 1000 + 5);
  }
  tick();
}

const LOGO = '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><rect x="2" y="4" width="9" height="16" rx="2"/><rect x="13" y="4" width="9" height="16" rx="2"/><path d="M2 12h9M13 12h9"/></svg>';
const BACKLINK = `<a href="https://countdowngenerator.github.io/" target="_blank" rel="noopener" title="Countdown Generator" aria-label="Countdown Generator">${LOGO}</a>`;
const card = (cls, ch) => `<svg class="${cls}" viewBox="0 0 50 70"><rect width="50" height="70" rx="6"/><text x="25" y="56" text-anchor="middle">${ch}</text></svg>`;
function setDigit(el, ch) {
  const old = el.dataset.ch;
  if (old === ch) return;
  el.dataset.ch = ch;
  // The old card's bottom half stays until its top half has folded down.
  el.innerHTML = card('', ch) + (old ? card('bottom', old) + card('top', old) : '') + '<i></i>';
}
function draw(units) {
  const clock = $('clock');
  units.forEach((u, i) => {
    let el = clock.children[i];
    if (!el || el.firstChild.children.length !== u.text.length) {
      const fresh = document.createElement('div');
      fresh.className = 'unit';
      fresh.style.setProperty('--n', u.text.length);
      fresh.innerHTML = '<div class="digits">' + '<div class="digit"></div>'.repeat(u.text.length) + '</div><span></span>';
      if (el) el.replaceWith(fresh); else clock.append(fresh);
      el = fresh;
    }
    [...u.text].forEach((ch, j) => setDigit(el.firstChild.children[j], ch));
    el.lastChild.textContent = u.label;
  });
}
function paint(id) {
  color = Object.hasOwn(COLORS, id) ? id : 'yellow';
  const c = COLORS[color];
  const vars = { bg: c.bg, on: c.bg, fg: c.fg, accent: c.fg, line: c.fg, tile: c.tile, tfg: c.tfg };
  for (const [k, v] of Object.entries(vars)) document.body.style.setProperty('--' + k, v);
  document.querySelector(`#colors [value=${color}]`).checked = true;
}
function start(name, target, day) {
  current = { name, target, day };
  const end = new Date(target).getTime();
  const when = new Date(end).toLocaleString('en-US', day ? { dateStyle: 'full' } : { dateStyle: 'full', timeStyle: 'short' });
  $('clock').textContent = '';
  function tick() {
    const p = cdParts(end, Date.now());
    draw(p.units);
    $('when').textContent = (p.past ? 'Since ' : 'Until ') + when;
    $('spoken').textContent = p.units.map(u => Number(u.text) + ' ' + u.label).join(', ') + (p.past ? ' since ' : ' until ') + name;
    timer = setTimeout(tick, 1000 - Date.now() % 1000 + 5);
  }
  tick();
  if (viewed !== name + target) track('countdown viewed');
  viewed = name + target;
}
// Shrinks the title until the whole stream layout fits the screen.
function fit() {
  const h1 = view.querySelector('h1');
  h1.style.fontSize = '';
  if (!document.body.classList.contains('stream')) return;
  let size = parseFloat(getComputedStyle(h1).fontSize);
  while (size > 16 && (view.scrollHeight > innerHeight || h1.offsetHeight > innerHeight * .3)) h1.style.fontSize = (size *= .94) + 'px';
}
let lock;
async function layout() {
  const on = isStream() && !view.hidden;
  document.body.classList.toggle('stream', on);
  fit();
  // A stream can run for days: no recording of it, and no sleeping screen.
  if (on) window.posthog?.stopSessionRecording?.();
  try {
    if (on && !lock) lock = await navigator.wakeLock?.request('screen');
    if (!on && lock) { lock.release(); lock = null; }
  } catch {}
}
function show() {
  render();
  layout();
}
function render() {
  clearTimeout(timer);
  $('msg').textContent = '';
  openPanel();
  const p = new URLSearchParams(location.hash.slice(1));
  paint(p.get('c'));
  if (fixed) return start(view.querySelector('h1').textContent, fixed, 'day' in view.dataset);
  const end = new Date(p.get('t') ? Number(p.get('t')) : NaN);
  const ok = !isNaN(end);
  $('home').hidden = ok;
  view.hidden = !ok;
  document.title = 'Countdown Generator';
  if (!ok) return document.body.removeAttribute('style');
  $('title').textContent = document.title = p.get('n') || 'Countdown';
  start(document.title, end.toISOString(), false);
  scrollTo(0, 0);
}
$('colors').innerHTML = '<legend>Color</legend>' + Object.entries(COLORS).map(([id, c]) => `<label title="${c.label}" style="background:${c.bg}"><input type="radio" name="color" value="${id}" aria-label="${c.label}"></label>`).join('');
// Each button opens its own panel. Only one is open at a time.
const PANELS = { embed: 'code', customize: 'colors', 'more-options': 'menu' };
function openPanel(button) {
  for (const [b, panel] of Object.entries(PANELS)) {
    $(panel).hidden = b !== button;
    $(b).setAttribute('aria-expanded', b === button);
  }
}
function toggle(button) {
  const open = $(PANELS[button]).hidden;
  openPanel(open && button);
  $('msg').textContent = '';
  return open;
}
$('customize').onclick = () => { if (toggle('customize')) track('customize opened'); };
$('more-options').onclick = () => { if (toggle('more-options')) track('more options opened'); };
$('menu').addEventListener('click', () => openPanel());
addEventListener('click', e => { if (!$('menu').hidden && !e.target.closest('.more')) openPanel(); });
addEventListener('keydown', e => {
  if (e.key !== 'Escape' || $('menu').hidden) return;
  openPanel();
  $('more-options').focus();
});
$('colors').onchange = e => {
  paint(e.target.value);
  const p = new URLSearchParams(location.hash.slice(1));
  p.set('c', color);
  history.replaceState(null, '', '#' + p);
  $('msg').textContent = '';
  track('color changed');
};
addEventListener('hashchange', show);
addEventListener('resize', fit);
document.fonts.ready.then(fit);
document.addEventListener('visibilitychange', () => {
  if (document.hidden) return;
  if (lock?.released) lock = null;
  layout();
});
$('logo').innerHTML = LOGO + '<span>Countdown Generator</span>';
function leaveStream() {
  if (!isStream()) return;
  history.replaceState(null, '', setStream(false));
  if (document.fullscreenElement) document.exitFullscreen();
  layout();
}
$('full').onclick = async () => {
  history.replaceState(null, '', setStream(true));
  layout();
  track('full screen opened');
  try { await document.documentElement.requestFullscreen(); } catch {}
};
$('exit').onclick = leaveStream;
document.addEventListener('fullscreenchange', () => { if (!document.fullscreenElement) leaveStream(); });
addEventListener('keydown', e => { if (e.key === 'Escape') leaveStream(); });
let idle;
addEventListener('pointermove', () => {
  document.body.classList.add('moving');
  clearTimeout(idle);
  idle = setTimeout(() => document.body.classList.remove('moving'), 2500);
});
$('stream').onclick = async () => {
  const link = location.origin + setStream(true);
  const ok = await copy(link);
  $('msg').textContent = ok ? 'Stream link copied. Add it as a 1920 × 1080 browser source in OBS.' : 'Copying is blocked here. Use this link: ' + link;
  track('stream link copied', { copied: ok });
};
if (form) {
  const cards = [...document.querySelectorAll('.card')];
  const drawCards = () => {
    for (const card of cards) {
      const end = new Date(card.dataset.target).getTime();
      // A card stays up through the day of its event.
      card.parentNode.hidden = Date.now() > end + 86400000;
      if (card.parentNode.hidden || $('home').hidden) continue;
      const mini = card.lastChild;
      cdParts(end, Date.now()).units.forEach((u, i) => {
        const el = mini.children[i] || mini.appendChild(document.createElement('div'));
        const key = u.text + u.label;
        if (el.dataset.key === key) return;
        el.dataset.key = key;
        el.style.setProperty('--n', u.text.length);
        el.innerHTML = `<div>${[...u.text].map(ch => `<b>${ch}</b>`).join('')}</div><span>${u.label}</span>`;
      });
    }
  };
  addEventListener('hashchange', drawCards);
  (function beat() {
    drawCards();
    setTimeout(beat, 1000 - Date.now() % 1000 + 5);
  })();
  let editColor;
  form.onsubmit = e => {
    e.preventDefault();
    const p = new URLSearchParams({ n: $('name').value.trim(), t: new Date($('date').value).getTime() });
    if (editColor) p.set('c', editColor);
    track('countdown created', { name: p.get('n'), target: new Date(Number(p.get('t'))).toISOString(), edited: Boolean(editColor) });
    location.hash = p;
  };
  $('edit').onclick = () => {
    editColor = color;
    track('edit clicked');
    const d = new Date(current.target);
    $('name').value = current.name;
    $('date').value = new Date(d - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
    location.hash = '';
  };
  $('again').onclick = () => {
    track('make another clicked');
    form.reset();
    editColor = undefined;
    location.hash = '';
  };
}
async function copy(text) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
}
$('copy').onclick = async () => {
  openPanel();
  $('msg').textContent = '';
  if (navigator.share) {
    try {
      await navigator.share({ title: document.title, url: location.href });
      return track('countdown shared');
    } catch (e) {
      if (e.name === 'AbortError') return;
    }
  }
  const ok = await copy(location.href);
  $('msg').textContent = ok ? 'Link copied.' : 'Copy the link from the address bar.';
  track('link copied', { copied: ok });
};
$('embed').onclick = async () => {
  if (!toggle('embed')) return;
  const id = 'cd' + Math.random().toString(36).slice(2, 8);
  const config = JSON.stringify({ ...current, ...COLORS[color], label: undefined }).replace(/</g, '\\u003c');
  const box = $('code');
  box.value = `<div id="${id}">${BACKLINK}</div>\n<script>\n(function () {\n${cdParts}\n${cdEmbed}\ncdEmbed(document.getElementById("${id}"), ${config});\n})();\n</script>`;
  const ok = await copy(box.value);
  $('msg').textContent = ok ? 'Embed code copied. Paste it into any web page.' : 'Copying is blocked here. Select the code below and copy it.';
  if (!ok) box.select();
  track('embed code copied', { copied: ok });
};
show();
