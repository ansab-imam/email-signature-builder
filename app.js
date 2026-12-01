// UI wiring: reads the form, calls Signature.buildSignature, shows a live preview,
// copies the result, and remembers inputs in localStorage.
(function () {
  'use strict';

  const STORAGE_KEY = 'email-signature-builder:v1';
  const DEFAULTS = {
    name: 'Sam Carter', title: 'Account Manager', company: 'Northwind Studio',
    phone: '+44 20 7946 0958', email: 'sam@northwind.example', website: 'northwind.example',
    color: '#0f766e', logo: '', logoSize: '72', disclaimer: '',
    linkedin: 'linkedin.com/in/samcarter', x: '', instagram: '', facebook: '', youtube: '', booking: '',
  };
  const PLACEHOLDERS = {
    linkedin: 'linkedin.com/in/yourname', x: 'x.com/yourname', instagram: 'instagram.com/yourname',
    facebook: 'facebook.com/yourpage', youtube: 'youtube.com/@yourchannel', booking: 'calendly.com/yourname',
  };
  const FIELDS = Object.keys(DEFAULTS);

  const $ = (id) => document.getElementById(id);
  let current = { html: '', text: '' };

  // Link inputs are generated from the same list the builder uses, so they never drift apart.
  Signature.LINK_KEYS.forEach((key) => {
    const label = document.createElement('label');
    label.className = 'field';
    const span = document.createElement('span');
    span.textContent = Signature.LINK_LABELS[key];
    const input = document.createElement('input');
    input.id = key;
    input.type = 'text';
    input.inputMode = 'url';
    input.placeholder = PLACEHOLDERS[key];
    label.append(span, input);
    $('link-fields').append(label);
  });

  function load() {
    try { return { ...DEFAULTS, ...JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}') }; } catch { return { ...DEFAULTS }; }
  }

  function save(state) {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch { /* storage unavailable */ }
  }

  function readForm() {
    const state = {};
    FIELDS.forEach((k) => { state[k] = $(k).value; });
    return state;
  }

  function writeForm(state) {
    FIELDS.forEach((k) => { $(k).value = state[k]; });
    syncPicker();
  }

  function syncPicker() {
    if (/^#[0-9a-f]{6}$/i.test($('color').value)) $('colorPicker').value = $('color').value.toLowerCase();
  }

  function render() {
    const state = readForm();
    save(state);
    try {
      current = { html: Signature.buildSignature(state), text: Signature.buildPlainText(state) };
      $('preview').innerHTML = current.html;
      $('error').hidden = true;
      $('output').hidden = false;
    } catch (err) {
      $('error').textContent = err.message;
      $('error').hidden = false;
      $('output').hidden = true;
    }
  }

  function status(message) { $('copy-status').textContent = message; }

  // Rich copy puts real formatted HTML on the clipboard, which is what Gmail and Outlook expect.
  async function copyRich() {
    try {
      if (window.ClipboardItem && navigator.clipboard && navigator.clipboard.write) {
        await navigator.clipboard.write([new ClipboardItem({
          'text/html': new Blob([current.html], { type: 'text/html' }),
          'text/plain': new Blob([current.text], { type: 'text/plain' }),
        })]);
      } else {
        // Older browsers: select the rendered preview and use the legacy copy command.
        const range = document.createRange();
        range.selectNodeContents($('preview'));
        const sel = window.getSelection();
        sel.removeAllRanges();
        sel.addRange(range);
        const ok = document.execCommand('copy');
        sel.removeAllRanges();
        if (!ok) throw new Error('copy failed');
      }
      status('Copied. Paste it into your email signature settings.');
    } catch {
      status('Could not copy. Select the preview and copy it manually.');
    }
  }

  async function copyPlain(value, label) {
    try {
      await navigator.clipboard.writeText(value);
      status(`${label} copied.`);
    } catch {
      status('Could not copy. Your browser blocked clipboard access.');
    }
  }

  writeForm(load());
  $('sig-form').addEventListener('input', (e) => {
    if (e.target.id === 'colorPicker') $('color').value = e.target.value;
    if (e.target.id === 'color') syncPicker();
    render();
  });
  $('sig-form').addEventListener('submit', (e) => e.preventDefault());
  $('reset').addEventListener('click', () => { writeForm(DEFAULTS); render(); status(''); });
  $('copy-rich').addEventListener('click', copyRich);
  $('copy-html').addEventListener('click', () => copyPlain(current.html, 'HTML'));
  $('copy-text').addEventListener('click', () => copyPlain(current.text, 'Plain text'));
  render();
})();
