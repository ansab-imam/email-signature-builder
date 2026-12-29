import test from 'node:test';
import assert from 'node:assert/strict';

// signature.js is a classic script that registers itself on globalThis.
await import('../signature.js');
const { buildSignature, buildPlainText, normaliseUrl, displayUrl } = globalThis.Signature;

const base = {
  name: 'Sam Carter', title: 'Account Manager', company: 'Northwind Studio',
  phone: '+44 20 7946 0958', email: 'sam@northwind.example', website: 'northwind.example',
};

test('builds a table-based signature with inline styles only', () => {
  const html = buildSignature(base);
  assert.match(html, /^<table/);
  assert.ok(!/<style|class=/.test(html), 'no <style> blocks or classes');
  assert.match(html, /Sam Carter/);
  assert.match(html, /Account Manager &middot; Northwind Studio/);
});

test('makes phone, email and website clickable', () => {
  const html = buildSignature(base);
  assert.match(html, /href="tel:\+442079460958"/);
  assert.match(html, /href="mailto:sam@northwind.example"/);
  assert.match(html, /href="https:\/\/northwind.example\/" style="[^"]*">northwind.example</);
});

test('phone extensions go into the tel: link as ;ext= instead of extra digits', () => {
  for (const phone of ['+1 212 555 0101 ext. 12', '+1 (212) 555-0101 x12', '+1 212 555 0101 #12', '+1 212 555 0101 Extension 12']) {
    const html = buildSignature({ ...base, phone });
    assert.match(html, /href="tel:\+12125550101;ext=12"/, phone);
    assert.ok(html.includes(`>${phone}</a>`), 'number shown as typed: ' + phone);
  }
  assert.match(buildSignature({ ...base, phone: '0800 123 4567' }), /href="tel:08001234567"/);
  assert.throws(() => buildSignature({ ...base, phone: '12 ext. 345' }), /too short/);
});

test('accepts an email pasted with its mailto: prefix', () => {
  const html = buildSignature({ ...base, email: 'MAILTO:sam@northwind.example' });
  assert.match(html, /href="mailto:sam@northwind.example"[^>]*>sam@northwind.example</);
  assert.ok(!html.includes('mailto:mailto:'));
  assert.equal(buildPlainText({ name: 'Sam', email: 'mailto: sam@northwind.example' }), 'Sam\nsam@northwind.example');
});

test('escapes HTML in every field', () => {
  const html = buildSignature({ name: '<script>alert(1)</script>', company: 'A & B "Co"' });
  assert.ok(!html.includes('<script>'));
  assert.match(html, /&lt;script&gt;/);
  assert.match(html, /A &amp; B &quot;Co&quot;/);
});

test('leaves out rows and cells that are empty', () => {
  const html = buildSignature({ name: 'Sam Carter' });
  assert.ok(!html.includes('<img'));
  assert.ok(!html.includes('mailto:'));
  assert.ok(!html.includes('&middot;'));
});

test('adds a logo with a fixed width', () => {
  const html = buildSignature({ ...base, logo: 'https://northwind.example/logo.png', logoSize: 80 });
  assert.match(html, /<img src="https:\/\/northwind.example\/logo.png" alt="Northwind Studio" width="80"/);
});

test('social links appear in a fixed order with readable labels', () => {
  const html = buildSignature({ ...base, booking: 'cal.example/sam', linkedin: 'linkedin.com/in/sam' });
  assert.ok(html.indexOf('>LinkedIn<') < html.indexOf('>Book a call<'));
  assert.match(html, /href="https:\/\/cal.example\/sam"/);
});

test('uses the accent colour for the divider and links', () => {
  const html = buildSignature({ ...base, color: '#AA3300' });
  assert.match(html, /border-left:3px solid #aa3300/);
  assert.throws(() => buildSignature({ ...base, color: 'red' }), /hex colour/);
});

test('plain-text version', () => {
  const text = buildPlainText({ ...base, linkedin: 'https://www.linkedin.com/in/sam/', disclaimer: 'Confidential.' });
  assert.equal(text, [
    'Sam Carter',
    'Account Manager · Northwind Studio',
    '+44 20 7946 0958 | sam@northwind.example | northwind.example',
    'LinkedIn: linkedin.com/in/sam',
    '',
    'Confidential.',
  ].join('\n'));
});

test('URL handling', () => {
  assert.equal(normaliseUrl('example.com', 'Site'), 'https://example.com/');
  assert.equal(normaliseUrl('', 'Site'), '');
  assert.throws(() => normaliseUrl('javascript:alert(1)', 'Site'), /http/);
  assert.throws(() => normaliseUrl('not a url', 'Site'), /valid/);
  assert.equal(displayUrl('https://www.example.com/'), 'example.com');
});

test('rejects bad input', () => {
  assert.throws(() => buildSignature({ name: '  ' }), /Name is required/);
  assert.throws(() => buildSignature({ ...base, email: 'sam@' }), /Email/);
  assert.throws(() => buildSignature({ ...base, phone: '12' }), /too short/);
  assert.throws(() => buildSignature({ ...base, logo: 'x.png', logoSize: 500 }), /Logo URL|Logo size/);
});
