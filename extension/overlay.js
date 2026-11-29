// Overlay frame (sits inside the web page you're on). Loads a System page from the site, nothing else.
const SITE = 'https://zidansyam14.github.io/system/';
const want = decodeURIComponent(location.hash.slice(1));
const f = document.getElementById('f');
if (want.startsWith(SITE)) { f.src = want; f.onload = () => f.focus(); }
