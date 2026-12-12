/** Tailwind v3 config: builds css/tailwind.css from the classes used in index.html.
 *  Rebuild after adding or changing Tailwind classes:  npm install && npm run build:css */
module.exports = {
  content: ['./index.html'],
  // dark: follows the app's own reading theme (class theme-* on <body>), not the OS setting
  darkMode: ['variant', ['&:is(.theme-dark *)', '&:is(.theme-midnight *)']],
  theme: { extend: {} },
  plugins: [],
};
