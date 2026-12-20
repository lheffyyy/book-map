import { mountClassicReader, isClassicReaderRoute } from './app.js';
import { mountCatalog } from './chronoatlas.js';

const STYLE_IDS = { atlas: 'style-atlas', classic: 'style-classic' };

function ensureStyles() {
  if (!document.getElementById(STYLE_IDS.atlas)) {
    const link = document.createElement('link');
    link.id = STYLE_IDS.atlas;
    link.rel = 'stylesheet';
    link.href = 'css/chronoatlas.css?v=20261220h';
    document.head.appendChild(link);
  }
  if (!document.getElementById(STYLE_IDS.classic)) {
    const link = document.createElement('link');
    link.id = STYLE_IDS.classic;
    link.rel = 'stylesheet';
    link.href = 'css/ming-reader.css?v=20261220g';
    link.disabled = true;
    document.head.appendChild(link);
  }
}

function setMode(mode) {
  document.getElementById(STYLE_IDS.atlas).disabled = false;
  document.getElementById(STYLE_IDS.classic).disabled = mode !== 'classic';
  document.body.dataset.mode = mode;
  document.title = mode === 'classic' ? '《明朝那些事儿》· BookMap' : 'BookMap · 历史书脉';
}

let catalogMounted = false;
let readerMounted = false;

async function route() {
  const root = document.querySelector('#app');
  if (isClassicReaderRoute(location.hash)) {
    if (catalogMounted) catalogMounted = false;
    setMode('classic');
    readerMounted = await mountClassicReader(root, { wasMounted: readerMounted });
    return;
  }
  if (readerMounted) readerMounted = false;
  setMode('atlas');
  catalogMounted = await mountCatalog(root, { wasMounted: catalogMounted });
}

function start() {
  ensureStyles();
  if (!location.hash || location.hash === '#') {
    location.hash = '#/atlas';
    return;
  }
  window.addEventListener('hashchange', () => route());
  route();
}

start();