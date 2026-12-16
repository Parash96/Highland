// Contact (owned by P1-sections): partners copy, the enquiry form (visible labels, inline validation),
// where-to-buy placeholders and social links. Still screen, no moving background.
// The form makes no network call: a valid submit shows a thank-you state in a role="status" live region.
import { createStub } from '../lib/contract.js';
import { contact as copy } from '../data/copy.js';
import { ScrollTrigger } from '../lib/smooth.js';
import { mountScene } from '../fx/index.js';
import { h, revealOnScroll, lifecycle } from './util.js';

const PARTNERS = copy.partners
  || 'Distributors, exporters and retail partners: tell us your market and the labels you have in mind. We will come back with the range, the terms and the logistics.';
const BUY = ['Kathmandu Valley', 'Pokhara', 'Chitwan and the Terai', 'Export markets'];
const SOCIAL = [
  { name: 'Instagram', href: 'https://www.instagram.com/' },
  { name: 'Facebook', href: 'https://www.facebook.com/' },
];
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

const FIELDS = [
  { name: 'name', label: copy.fields.name, type: 'text', auto: 'name', required: true, msg: 'Please tell us your name.' },
  { name: 'email', label: copy.fields.email, type: 'email', auto: 'email', required: true, msg: 'Please enter an email address like name@company.com.' },
  { name: 'company', label: copy.fields.company, type: 'text', auto: 'organization', required: false },
  { name: 'country', label: 'Country', type: 'text', auto: 'country-name', required: true, msg: 'Please tell us which country you are in.' },
  { name: 'topic', label: 'Enquiry type', type: 'select', auto: 'off', required: true },
  { name: 'message', label: copy.fields.message, type: 'textarea', auto: 'off', required: true, msg: 'Please write a short message (at least 10 characters).' },
];

function validate(f, value) {
  const v = value.trim();
  if (!f.required) return '';
  if (!v) return f.msg || '';
  if (f.name === 'email' && !EMAIL_RE.test(v)) return f.msg;
  if (f.name === 'message' && v.length < 10) return f.msg;
  return '';
}

export function initContact(root = document.getElementById('contact')) {
  if (!root) return createStub();
  const grid = root.querySelector('.contact__grid');
  const head = root.querySelector('.section__head');
  head.querySelector('.lede').after(h('p', 'contact__partners', PARTNERS));

  // ---------------- form ----------------
  const form = h('form', 'form');
  form.id = 'enquiry';
  form.noValidate = true;
  form.setAttribute('aria-label', 'Enquiry');
  const inputs = {};
  const errors = {};
  FIELDS.forEach((f) => {
    const field = h('div', `field field--${f.name}`);
    const label = h('label', '', f.label);
    const id = `f-${f.name}`;
    label.htmlFor = id;
    let input;
    if (f.type === 'select') {
      input = h('select');
      copy.topics.forEach((t) => input.appendChild(Object.assign(h('option', '', t), { value: t })));
    } else if (f.type === 'textarea') {
      input = h('textarea');
      input.rows = 5;
    } else {
      input = h('input');
      input.type = f.type;
    }
    input.id = id;
    input.name = f.name;
    input.autocomplete = f.auto;
    if (f.required) input.required = true;
    const err = h('span', 'error');
    err.id = `err-${f.name}`;
    input.setAttribute('aria-describedby', err.id);
    inputs[f.name] = input;
    errors[f.name] = err;
    field.append(label, input, err);
    form.appendChild(field);

    const check = () => {
      const m = validate(f, input.value);
      err.textContent = m;
      input.setAttribute('aria-invalid', m ? 'true' : 'false');
      field.classList.toggle('has-error', !!m);
      return !m;
    };
    input.addEventListener('blur', () => { if (input.value || input.dataset.touched) { input.dataset.touched = '1'; check(); } });
    input.addEventListener('input', () => { if (input.dataset.touched) check(); });
    f.check = check;
  });
  const actions = h('div', 'form__actions');
  const submit = h('button', 'btn', copy.submit);
  submit.type = 'submit';
  actions.append(submit, h('p', 'form__note', copy.pitchNote));
  form.appendChild(actions);

  // the live region exists from the start so the thank-you is announced when it is filled
  const status = h('div', 'form__status');
  status.setAttribute('role', 'status');
  status.setAttribute('aria-live', 'polite');
  const wrap = h('div', 'form__wrap');
  wrap.append(form, status);

  form.addEventListener('submit', (e) => {
    e.preventDefault(); // no network: this is a pitch preview
    let first = null;
    FIELDS.forEach((f) => { inputs[f.name].dataset.touched = '1'; if (!f.check() && !first) first = inputs[f.name]; });
    if (first) { first.focus(); return; }
    form.hidden = true;
    status.classList.add('is-done');
    status.textContent = '';
    const thanks = h('p', 'form__thanks', 'Thank you.');
    const sub = h('p', 'form__sub', "This pitch preview doesn't send messages yet.");
    const again = h('button', 'form__again label', 'Write another');
    again.type = 'button';
    again.addEventListener('click', () => {
      form.reset();
      FIELDS.forEach((f) => { delete inputs[f.name].dataset.touched; errors[f.name].textContent = ''; inputs[f.name].removeAttribute('aria-invalid'); });
      status.classList.remove('is-done');
      status.textContent = '';
      form.hidden = false;
      inputs.name.focus();
    });
    thanks.tabIndex = -1;
    status.append(thanks, sub, again);
    thanks.focus({ preventScroll: true }); // F10: the form just vanished, so keep focus in the page flow
  });

  // ---------------- side ----------------
  const side = root.querySelector('.contact__side');
  side.textContent = '';
  const buy = h('div', 'contact__block');
  buy.dataset.placeholder = '';
  buy.append(h('h3', '', copy.buy.heading), h('p', 'mute', copy.buy.text));
  const ul = h('ul', 'contact__buy');
  BUY.forEach((r) => {
    const li = h('li');
    li.append(h('span', '', r), h('span', 'mute', 'Partner to be announced'));
    ul.appendChild(li);
  });
  buy.appendChild(ul);
  const soc = h('div', 'contact__block');
  soc.dataset.placeholder = '';
  soc.appendChild(h('h3', '', copy.social.heading));
  const sl = h('ul', 'contact__social');
  SOCIAL.forEach((s) => {
    const li = h('li');
    const a = h('a', 'label', s.name);
    a.href = s.href;
    a.target = '_blank';
    a.rel = 'noopener noreferrer';
    a.append(h('span', 'visually-hidden', ' (opens in a new tab)'));
    li.appendChild(a);
    sl.appendChild(li);
  });
  soc.appendChild(sl);
  side.append(buy, soc);

  grid.querySelector('form').replaceWith(wrap);
  revealOnScroll([...head.children, wrap, buy, soc], { stagger: 0.08 });

  // backdrop: a slow amber pour, very dark (poster only under reduced motion / lite)
  const sceneHost = h('div', 'scene contact__scene');
  sceneHost.setAttribute('aria-hidden', 'true');
  root.insertBefore(sceneHost, root.firstChild);
  const scene = mountScene(sceneHost, 'video:contact');
  const live = lifecycle(root, [scene]);
  ScrollTrigger.create({ trigger: root, start: 'top bottom', end: 'bottom top', onUpdate: (self) => scene.setProgress(self.progress) });
  return createStub({
    ready: scene.ready, resize() { scene.resize(); }, start() { live.start(); }, stop() { live.stop(); },
    setProgress(p) { scene.setProgress(p); }, dispose() { live.dispose(); scene.dispose(); },
  });
}
