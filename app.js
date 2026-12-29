const $ = id => document.getElementById(id);
const form = $('form');
const view = $('view');
const fixed = view.dataset.target;
let timer;
function start(end, dayOnly) {
  const when = new Date(end).toLocaleString([], dayOnly ? { dateStyle: 'full' } : { dateStyle: 'full', timeStyle: 'short' });
  function tick() {
    const s = Math.max(0, Math.ceil((end - Date.now()) / 1000));
    $('d').textContent = Math.floor(s / 86400);
    $('h').textContent = String(Math.floor(s / 3600) % 24).padStart(2, '0');
    $('m').textContent = String(Math.floor(s / 60) % 60).padStart(2, '0');
    $('s').textContent = String(s % 60).padStart(2, '0');
    const over = Date.now() - end < 86400000 ? 'It is here! ' : 'This date has passed: ';
    $('when').textContent = s ? when : over + when;
    if (!s) clearInterval(timer);
  }
  timer = setInterval(tick, 1000);
  tick();
}
function show() {
  clearInterval(timer);
  $('msg').textContent = '';
  if (fixed) return start(new Date(fixed).getTime(), 'day' in view.dataset);
  const p = new URLSearchParams(location.hash.slice(1));
  const end = Number(p.get('t'));
  const ok = end > 0 && !isNaN(new Date(end));
  form.hidden = ok;
  view.hidden = !ok;
  document.title = 'Countdown Generator';
  if (!ok) return;
  $('title').textContent = document.title = p.get('n') || 'Countdown';
  start(end);
}
if (form) {
  form.onsubmit = e => {
    e.preventDefault();
    location.hash = new URLSearchParams({ n: $('name').value.trim(), t: new Date($('date').value).getTime() });
  };
  $('again').onclick = () => { location.hash = ''; };
  addEventListener('hashchange', show);
}
$('copy').onclick = async () => {
  try {
    await navigator.clipboard.writeText(location.href);
    $('msg').textContent = 'Link copied.';
  } catch {
    $('msg').textContent = 'Copy the link from the address bar.';
  }
};
show();
