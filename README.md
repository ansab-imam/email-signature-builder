# Email Signature Builder

A small, dependency-free web app that builds a clean, professional email signature. Fill in your name, role, contact details, accent colour, logo and links, watch the preview update, then copy the signature and paste it into Gmail, Outlook or Apple Mail. The output uses the table layout and inline styles that email apps actually render, so it looks the same for the person reading it as it does for you. It is aimed at anyone who wants a tidy signature without paying for a signature service or wrestling with HTML. Everything runs in the browser; nothing is sent anywhere.

## Screenshot

![Screenshot](docs/screenshot.jpg)

## Features

- Name, job title, company, phone, email and website, with clickable phone (`tel:`), email (`mailto:`) and website links
- Phone extensions such as `ext. 12` or `x12` are added to the phone link the standard way (`;ext=12`), so tapping the number dials the right line, and an email pasted with a `mailto:` prefix is cleaned up
- Accent colour (colour picker or hex code) used for the divider line and links
- Optional logo from a hosted image URL, with an adjustable width
- Optional links to LinkedIn, X, Instagram, Facebook, YouTube and a booking page
- Optional disclaimer in small grey text
- Three ways to copy: formatted signature (for pasting into email settings), raw HTML, or plain text
- Step-by-step notes on where to paste it in Gmail, Outlook and Apple Mail
- Empty fields are left out completely, so there are no stray separators or blank lines
- Everything you type is escaped, and only `http(s)` links are accepted
- Settings saved in your browser (localStorage) and a Reset button
- Responsive down to 375px, keyboard accessible, no frameworks, no build step

## How to use

Open `index.html` directly in a browser. That's it.

If you prefer serving it locally (for example so the clipboard API is available in every browser), run:

```bash
npx serve .
```

and open the URL it prints.

Then:

1. Fill in your details. The preview updates as you type.
2. Click **Copy signature**.
3. Open your email signature settings and paste:
   - **Gmail:** Settings → See all settings → General → Signature → Create new
   - **Outlook (web and new Outlook):** Settings → Account → Signatures
   - **Apple Mail:** Mail → Settings → Signatures, add one, and untick "Always match my default message font"

## Why a logo needs a hosted URL

Gmail and Outlook block images that are embedded in the signature itself (base64 or attachments), or show them as attachments. A link to a public image, such as your logo on your own website, is the only option that reliably shows up for the person reading your email. Use a PNG or JPG around twice the width you display it at, so it stays sharp on high-resolution screens.

## What the output looks like

For a name, title, company, phone and website, the builder produces a single table like this (shortened):

```html
<table cellpadding="0" cellspacing="0" border="0" role="presentation" style="border-collapse:collapse;font-family:Arial, Helvetica, sans-serif;">
  <tr>
    <td style="padding:0 0 0 12px;border-left:3px solid #0f766e;vertical-align:top;">
      <!-- name, title · company, phone | email | website, links -->
    </td>
  </tr>
</table>
```

No `<style>` blocks, no classes, no web fonts: email apps strip all of those.

## Run tests

Requires Node.js 20 or newer. There are no dependencies to install.

```bash
npm test
```

Tests use Node's built-in `node:test` runner and cover the table and inline-style output, clickable phone, email and website links, phone extensions and pasted `mailto:` addresses, HTML escaping, empty fields being left out, the logo, link order, the accent colour, the plain-text version, URL handling (including rejecting `javascript:` links) and invalid input.

## Project structure

```
.
├── index.html                Page markup
├── styles.css                Styles
├── app.js                    UI wiring, preview, clipboard, localStorage
├── signature.js              Pure signature builder (no DOM)
├── tests/
│   └── signature.test.mjs    Unit tests
├── docs/
│   └── screenshot.jpg        Screenshot used in this README
├── package.json
├── LICENSE
└── README.md
```

`signature.js` is a plain script that registers `globalThis.Signature`. That lets the page load it with a normal `<script>` tag (so it works from `file://`, where ES modules are blocked) while the tests load the same file with `import`.

## License

MIT © 2026 Socialist Fox. See [LICENSE](LICENSE).
