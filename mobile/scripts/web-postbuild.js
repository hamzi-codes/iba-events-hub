// Runs after `expo export --platform web`. Adds the install-to-home-screen tags that Expo does not write,
// so the hosted web version can be added to a phone's home screen and opens like an app.
const fs = require('fs');
const path = require('path');

const file = path.join(__dirname, '..', 'dist', 'index.html');
let html = fs.readFileSync(file, 'utf8');
if (!html.includes('rel="manifest"')) {
  const tags = [
    '<link rel="manifest" href="/manifest.json">',
    '<link rel="apple-touch-icon" href="/apple-touch-icon.png">',
    '<meta name="apple-mobile-web-app-capable" content="yes">',
    '<meta name="mobile-web-app-capable" content="yes">',
    '<meta name="apple-mobile-web-app-title" content="Events Hub">',
    '<meta name="apple-mobile-web-app-status-bar-style" content="black-translucent">',
  ].join('\n');
  const style = '<style>body{background:#E3E9F4}</style>';
  html = html.replace('</head>', `${tags}\n${style}\n</head>`);
  // Fill the whole screen, including behind the notch, when opened from the home screen.
  html = html.replace('content="width=device-width, initial-scale=1, shrink-to-fit=no"', 'content="width=device-width, initial-scale=1, shrink-to-fit=no, viewport-fit=cover"');
  fs.writeFileSync(file, html);
}
console.log('web-postbuild: install tags added');
