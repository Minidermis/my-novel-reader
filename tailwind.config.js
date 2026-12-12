/** Tailwind v3 config: builds css/tailwind.css from the classes used in index.html.
 *  Rebuild after adding or changing Tailwind classes:  npm install && npm run build:css */
module.exports = {
  content: ['./index.html'],
  darkMode: 'media', // same as the Play CDN default the site used before
  theme: { extend: {} },
  plugins: [],
};
