// Apps page: the order card. It writes the message; WhatsApp or the mail app sends it.
import { APPS, CONTACT, wa } from './catalog.js';
import { $ } from './site.js';

const card = $('.order'), form = $('form', card); let app = null;
const say = () => { const d = new FormData(form), t = k => (d.get(k) || '').trim(), who = [t('name'), t('business')].filter(Boolean).join(', '); return [`Hi Sallu! ${app.demo ? 'I would like to see a demo of' : 'I would like to order this app:'} ${app.name}.`, who && `From: ${who}`, t('note') && `Details: ${t('note')}`].filter(Boolean).join('\n'); };
document.addEventListener('click', e => {
  const b = e.target.closest('[data-order]'); if (!b) return; app = APPS.find(a => a.id === b.dataset.order); $('h2', card).textContent = app.demo ? `See ${app.name}` : `Order ${app.name}`; $('header p', card).textContent = app.demo ? 'It is a working prototype. Tell me where you would use it and I will show you.' : 'Nothing is charged now. I reply with scope, timeline and a fixed quote.'; card.showModal(); $('input', form).focus();
});
$('.shut2', card).addEventListener('click', () => card.close()); card.addEventListener('click', e => { if (e.target === card) card.close(); });
form.addEventListener('submit', e => { e.preventDefault(); const by = e.submitter?.value; if (by === 'mail') location.href = `mailto:${CONTACT.email}?subject=${encodeURIComponent(`${app.demo ? 'Demo' : 'Order'}: ${app.name}`)}&body=${encodeURIComponent(say())}`; else window.open(wa(say()), '_blank', 'noopener'); card.close(); });
