// Contact page: turns the form into a WhatsApp or email message. Nothing is stored on the site.
import { CONTACT, wa } from './catalog.js';
import { $ } from './site.js';

const form = $('#ask'), msg = form.elements.message, bad = $('#bad'); const pre = new URLSearchParams(location.search).get('about'); if (pre) { const r = [...form.elements.need].find(x => x.value.toLowerCase().includes(pre.toLowerCase())); if (r) r.checked = true; }
const check = () => { const ok = msg.value.trim().length > 0; bad.hidden = ok; msg.setAttribute('aria-invalid', !ok); return ok; };
msg.addEventListener('input', () => { if (!bad.hidden) check(); });
form.addEventListener('submit', e => {
  e.preventDefault(); if (!check()) { msg.focus(); return; } const d = new FormData(form), name = d.get('name').trim(), need = d.get('need'), text = `Hi Sallu!${name ? ` This is ${name}.` : ''}${need ? `\nI need: ${need}` : ''}\n\n${d.get('message').trim()}`;
  if (e.submitter?.value === 'mail') location.href = `mailto:${CONTACT.email}?subject=${encodeURIComponent('Website enquiry' + (need ? ': ' + need : ''))}&body=${encodeURIComponent(text)}`; else window.open(wa(text), '_blank', 'noopener');
});
