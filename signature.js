// Pure signature builder, shared by the browser and the tests.
// Written as a plain script that attaches to globalThis (no import/export) so it
// loads via a classic <script> tag on file:// and can still be imported by Node.
//
// Email clients strip <style> blocks and most modern CSS, so the output is a
// table layout with inline styles only. That is the one format Gmail, Outlook
// and Apple Mail all render the same way.
(function (root) {
  'use strict';

  const FONT = 'Arial, Helvetica, sans-serif';
  const LINK_KEYS = ['linkedin', 'x', 'instagram', 'facebook', 'youtube', 'booking'];
  const LINK_LABELS = { linkedin: 'LinkedIn', x: 'X', instagram: 'Instagram', facebook: 'Facebook', youtube: 'YouTube', booking: 'Book a call' };

  function clean(value) {
    return value === null || value === undefined ? '' : String(value).trim();
  }

  function escapeHtml(value) {
    return clean(value)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }

  // Accepts "example.com" or "https://example.com"; rejects anything that is not http(s).
  function normaliseUrl(value, label) {
    const v = clean(value);
    if (!v) return '';
    const withScheme = /^[a-z][a-z0-9+.-]*:/i.test(v) ? v : `https://${v}`;
    let url;
    try { url = new URL(withScheme); } catch { throw new RangeError(`${label} is not a valid web address`); }
    if (url.protocol !== 'https:' && url.protocol !== 'http:') throw new RangeError(`${label} must start with http:// or https://`);
    if (!url.hostname.includes('.')) throw new RangeError(`${label} is not a valid web address`);
    return url.href;
  }

  // Accepts an address pasted with its "mailto:" prefix, e.g. copied from a link.
  function normaliseEmail(value) {
    const v = clean(value).replace(/^mailto:/i, '').trim();
    if (!v) return '';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)) throw new RangeError('Email address is not valid');
    return v;
  }

  // Keeps digits and a leading + for the tel: link; shows the number as typed.
  // An extension ("ext. 12", "x12", "#12") becomes ";ext=12" (RFC 3966) instead
  // of being glued onto the number, which would make the link dial the wrong number.
  function telHref(value) {
    const v = clean(value);
    if (!v) return '';
    const ext = /^(.*\d.*?)\s*(?:extension|ext\.?|x|#)\s*(\d{1,6})\s*$/i.exec(v);
    const number = ext ? ext[1] : v;
    const digits = number.replace(/[^\d+]/g, '').replace(/(?!^)\+/g, '');
    if (digits.replace('+', '').length < 5) throw new RangeError('Phone number looks too short');
    return `tel:${digits}${ext ? `;ext=${ext[2]}` : ''}`;
  }

  function normaliseColor(value) {
    const v = clean(value) || '#0f766e';
    if (!/^#[0-9a-f]{6}$/i.test(v)) throw new RangeError('Accent colour must be a hex colour like #0f766e');
    return v.toLowerCase();
  }

  // Strips a link down to what people expect to see: "socialistfox.com", not "https://www.socialistfox.com/".
  function displayUrl(href) {
    return href.replace(/^https?:\/\//, '').replace(/^www\./, '').replace(/\/$/, '');
  }

  function normalise(input) {
    const name = clean(input.name);
    if (!name) throw new RangeError('Name is required');
    const links = LINK_KEYS
      .map((key) => ({ key, label: LINK_LABELS[key], href: normaliseUrl(input[key], LINK_LABELS[key]) }))
      .filter((l) => l.href);
    const logoSize = input.logoSize === undefined || clean(input.logoSize) === '' ? 72 : Number(input.logoSize);
    if (!Number.isFinite(logoSize) || logoSize < 24 || logoSize > 200) throw new RangeError('Logo size must be between 24 and 200 pixels');
    return {
      name,
      title: clean(input.title),
      company: clean(input.company),
      phone: clean(input.phone),
      tel: telHref(input.phone),
      email: normaliseEmail(input.email),
      website: normaliseUrl(input.website, 'Website'),
      logo: normaliseUrl(input.logo, 'Logo URL'),
      logoSize: Math.round(logoSize),
      color: normaliseColor(input.color),
      disclaimer: clean(input.disclaimer),
      links,
    };
  }

  function link(href, text, color) {
    return `<a href="${escapeHtml(href)}" style="color:${color};text-decoration:none;">${escapeHtml(text)}</a>`;
  }

  function buildSignature(input) {
    const s = normalise(input);
    const text = 'color:#333333;font-size:13px;line-height:1.5;';
    const muted = 'color:#666666;font-size:13px;line-height:1.5;';

    const roleLine = [s.title, s.company].filter(Boolean).map(escapeHtml).join(' &middot; ');
    const contact = [
      s.phone && link(s.tel, s.phone, '#333333'),
      s.email && link(`mailto:${s.email}`, s.email, '#333333'),
      s.website && link(s.website, displayUrl(s.website), s.color),
    ].filter(Boolean);
    const social = s.links.map((l) => link(l.href, l.label, s.color));

    const rows = [
      `<tr><td style="font-family:${FONT};font-size:16px;font-weight:bold;color:#111111;line-height:1.3;padding:0 0 2px;">${escapeHtml(s.name)}</td></tr>`,
      roleLine && `<tr><td style="font-family:${FONT};${muted}padding:0 0 6px;">${roleLine}</td></tr>`,
      contact.length && `<tr><td style="font-family:${FONT};${text}padding:0;">${contact.join(' &nbsp;|&nbsp; ')}</td></tr>`,
      social.length && `<tr><td style="font-family:${FONT};font-size:13px;line-height:1.5;padding:4px 0 0;">${social.join(' &nbsp;&middot;&nbsp; ')}</td></tr>`,
    ].filter(Boolean).join('');

    const details = `<table cellpadding="0" cellspacing="0" border="0" role="presentation" style="border-collapse:collapse;">${rows}</table>`;

    const logoCell = s.logo
      ? `<td style="padding:0 14px 0 0;vertical-align:top;"><img src="${escapeHtml(s.logo)}" alt="${escapeHtml(s.company || s.name)}" width="${s.logoSize}" style="display:block;width:${s.logoSize}px;max-width:${s.logoSize}px;height:auto;border:0;"></td>`
      : '';

    const main = `<table cellpadding="0" cellspacing="0" border="0" role="presentation" style="border-collapse:collapse;font-family:${FONT};">`
      + `<tr>${logoCell}<td style="padding:0 0 0 12px;border-left:3px solid ${s.color};vertical-align:top;">${details}</td></tr>`
      + '</table>';

    const disclaimer = s.disclaimer
      ? `<p style="font-family:${FONT};font-size:11px;line-height:1.4;color:#888888;margin:10px 0 0;max-width:520px;">${escapeHtml(s.disclaimer)}</p>`
      : '';

    return main + disclaimer;
  }

  // Plain-text version for clients or replies that strip HTML.
  function buildPlainText(input) {
    const s = normalise(input);
    return [
      s.name,
      [s.title, s.company].filter(Boolean).join(' · '),
      [s.phone, s.email, s.website && displayUrl(s.website)].filter(Boolean).join(' | '),
      ...s.links.map((l) => `${l.label}: ${displayUrl(l.href)}`),
      s.disclaimer && `\n${s.disclaimer}`,
    ].filter(Boolean).join('\n');
  }

  root.Signature = { buildSignature, buildPlainText, normaliseUrl, escapeHtml, displayUrl, LINK_KEYS, LINK_LABELS };
})(typeof globalThis !== 'undefined' ? globalThis : this);
