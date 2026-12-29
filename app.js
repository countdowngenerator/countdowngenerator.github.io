const $ = id => document.getElementById(id);
const form = $('form');
const view = $('view');
const fixed = view.dataset.target;
let timer;
let current;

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
  box.style.cssText = 'box-sizing:border-box;padding:32px;border-radius:20px;font-family:Archivo,Helvetica,Arial,sans-serif;background:#f9d423;color:#17150a';
  h.style.cssText = 'font-size:clamp(26px,5vw,44px);line-height:1.1;font-weight:700;overflow-wrap:anywhere';
  row.style.cssText = 'display:flex;flex-wrap:wrap;gap:20px;margin:28px 0 20px';
  foot.style.cssText = 'font-size:16px';
  h.textContent = o.name;
  box.append(h, row, foot);
  const t = new Date(o.target);
  function tick() {
    const p = cdParts(t.getTime(), Date.now());
    row.innerHTML = p.units.map(u => {
      const n = u.text.length;
      const digits = [...u.text].map(ch => '<svg viewBox="0 0 50 70" style="display:block;flex:1 1 0;min-width:0;max-width:76px"><rect width="50" height="70" rx="6" fill="#17150a"/><text x="25" y="56" text-anchor="middle" font-size="56" font-weight="700" fill="#f9d423">' + ch + '</text><path d="M0 35H50" stroke="#f9d423"/></svg>').join('');
      return '<div style="flex:' + n + ' 1 ' + n * 40 + 'px;max-width:' + n * 82 + 'px"><div style="display:flex;gap:6px">' + digits + '</div><div style="margin-top:10px;font-size:15px;font-weight:600">' + u.label + '</div></div>';
    }).join('');
    foot.textContent = (p.past ? 'Since ' : 'Until ') + t.toLocaleString('en-US', o.day ? { dateStyle: 'full' } : { dateStyle: 'full', timeStyle: 'short' });
    setTimeout(tick, 1000 - Date.now() % 1000 + 5);
  }
  tick();
}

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
}
function show() {
  clearTimeout(timer);
  $('msg').textContent = '';
  $('code').hidden = true;
  if (fixed) return start(view.querySelector('h1').textContent, fixed, 'day' in view.dataset);
  const p = new URLSearchParams(location.hash.slice(1));
  const end = new Date(p.get('t') ? Number(p.get('t')) : NaN);
  const ok = !isNaN(end);
  form.hidden = ok;
  view.hidden = !ok;
  document.title = 'Countdown Generator';
  if (!ok) return;
  $('title').textContent = document.title = p.get('n') || 'Countdown';
  start(document.title, end.toISOString(), false);
  scrollTo(0, 0);
}
if (form) {
  form.onsubmit = e => {
    e.preventDefault();
    location.hash = new URLSearchParams({ n: $('name').value.trim(), t: new Date($('date').value).getTime() });
  };
  $('edit').onclick = () => {
    const d = new Date(current.target);
    $('name').value = current.name;
    $('date').value = new Date(d - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
    location.hash = '';
  };
  $('again').onclick = () => {
    form.reset();
    location.hash = '';
  };
  addEventListener('hashchange', show);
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
  $('code').hidden = true;
  $('msg').textContent = await copy(location.href) ? 'Link copied.' : 'Copy the link from the address bar.';
};
$('embed').onclick = async () => {
  const id = 'cd' + Math.random().toString(36).slice(2, 8);
  const config = JSON.stringify(current).replace(/</g, '\\u003c');
  const box = $('code');
  box.value = `<div id="${id}"></div>\n<script>\n(function () {\n${cdParts}\n${cdEmbed}\ncdEmbed(document.getElementById("${id}"), ${config});\n})();\n</script>`;
  box.hidden = false;
  const ok = await copy(box.value);
  $('msg').textContent = ok ? 'Embed code copied. Paste it into any web page.' : 'Copying is blocked here. Select the code below and copy it.';
  if (!ok) box.select();
};
show();
