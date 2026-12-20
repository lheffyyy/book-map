const CATALOG_BOOK_ID = 'ming-chaoshi';
const MING_ERA_ID = 'cn-ming';
const MING_READER_HASH = '#/ming-those-things';

const state = {
  viewMode: 'filter',
  activeRegion: 'asia',
  activeCountry: 'china',
  selectedEraId: MING_ERA_ID,
  scopeFilter: 'all',
  searchQuery: '',
  panoramaOpen: true,
  showSpanBars: true,
  expandedEvents: { 'ming-jiajing': true },
  selectedBookId: null,
  drawerTab: 'background',
  selectedCharId: null,
  hoveredTrack: null,
};

let data = null;

function escapeHtml(value) {
  return String(value ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
}

function scopeMeta(id) {
  return data.scopes.find((item) => item.id === id) || data.scopes[0];
}

function track(id) {
  return data.tracks[id] || data.tracks.china;
}

function eraById(id) {
  return data.eras.find((item) => item.id === id);
}

function countryEras() {
  return data.eras.filter((item) => item.track === state.activeCountry);
}

function selectedEra() {
  return countryEras().find((item) => item.id === state.selectedEraId) || countryEras()[0];
}

/** 当前仅上线《明朝那些事儿》，且只挂在「明」这一朝代。 */
function booksInEra(era) {
  if (!era || era.id !== MING_ERA_ID) return [];
  return data.books.filter((book) => book.id === CATALOG_BOOK_ID && book.primaryEraId === MING_ERA_ID);
}

function matches(book) {
  if (state.scopeFilter !== 'all' && book.scope !== state.scopeFilter) return false;
  const query = state.searchQuery.trim().toLowerCase();
  if (!query) return true;
  return [book.title, book.author, book.historicalAnchor, book.background]
    .join('\n')
    .toLowerCase()
    .includes(query);
}

function panoramaBooks(era) {
  return booksInEra(era).filter((book) => {
    const span = (book.yearRange?.[1] || 0) - (book.yearRange?.[0] || 0);
    const isPanorama = book.scope === 'dynasty' || span >= 50;
    return isPanorama && matches(book);
  });
}

function booksForEvent(era, eventId) {
  return booksInEra(era).filter((book) => (
    (book.eventIds || []).includes(eventId) && matches(book)
  ));
}

function bookCountForTrack(trackId) {
  if (trackId !== 'china') return 0;
  return data.books.filter((book) => book.id === CATALOG_BOOK_ID && book.track === 'china').length;
}

function badge(trackId) {
  const item = track(trackId);
  return `<span class="track-badge" style="color:${item.color};background:${item.bg};border-color:${item.color}33"><i class="dot" style="background:${item.color}"></i>${escapeHtml(item.label)}</span>`;
}

function cover(book, large = false) {
  const cls = `cover${large ? ' large' : ''}`;
  if (book.coverImage) {
    const alt = `${book.title.replace(/[《》]/g, '')} 封面`;
    return `<span class="${cls} cover-photo"><img src="${escapeHtml(book.coverImage)}" alt="${escapeHtml(alt)}" loading="lazy" decoding="async"></span>`;
  }
  return `<span class="${cls}" style="background:linear-gradient(145deg, ${book.spineColor}, #1c1917)"><i style="background:${book.accentColor}"></i><small style="color:${book.accentColor}">${escapeHtml(book.pubYear)}</small><b>${escapeHtml(book.title.replace(/[《》]/g, ''))}</b></span>`;
}

function bookCard(book) {
  return `<button class="book book-entry" type="button" data-action="open-ming-reader" data-id="${escapeHtml(book.id)}" aria-label="打开${escapeHtml(book.title)}，查看人物关系与事件细节">
    ${cover(book)}
    <span class="book-entry-body">
      <span class="chips">${badge(book.track)}<span class="count">通代/全景 · ${book.yearRange[0]}–${book.yearRange[1]}</span></span>
      <h3>${escapeHtml(book.title)}</h3>
      <p class="meta">${escapeHtml(book.author)} · ${escapeHtml(book.historicalAnchor)}</p>
      <p class="book-entry-lead">顺着十六帝看人物、大事，以及人物与事件的连线。</p>
      <span class="book-entry-cta"><span class="hint-tags">人物关系</span><span class="hint-tags">事件细节</span><span class="hint-arrow">点击查看</span></span>
    </span>
  </button>`;
}

function selectCountry(countryId, fromMap = false) {
  state.activeCountry = countryId;
  const region = data.regions.find((item) => item.countries.includes(countryId));
  if (region) state.activeRegion = region.id;
  const first = data.eras.find((item) => item.track === countryId);
  if (first) {
    state.selectedEraId = first.id;
    const eventId = first.events?.[0]?.id;
    if (eventId) state.expandedEvents = { [eventId]: true };
  }
  if (fromMap) state.viewMode = 'filter';
}

function renderMap() {
  const selected = state.hoveredTrack || state.activeCountry;
  const node = data.mapNodes.find((item) => item.trackId === selected) || data.mapNodes[0];
  const nodes = data.mapNodes.map((item) => {
    const itemTrack = track(item.trackId);
    const count = bookCountForTrack(item.trackId);
    const on = state.activeCountry === item.trackId || state.hoveredTrack === item.trackId;
    return `<g data-action="select-country" data-id="${item.trackId}" data-from-map="1">
      ${on ? `<circle cx="${item.x}" cy="${item.y}" r="17" fill="${itemTrack.color}" fill-opacity="0.18"></circle>` : ''}
      <circle cx="${item.x}" cy="${item.y}" r="${state.activeCountry === item.trackId ? 10 : 8}" fill="${itemTrack.color}" stroke="#F7F4EC" stroke-width="2"></circle>
      <rect x="${item.x - 34}" y="${item.y - 29}" width="68" height="17" rx="8" fill="${state.activeCountry === item.trackId ? '#1C1917' : '#FBF9F5'}" stroke="${itemTrack.color}"></rect>
      <text x="${item.x}" y="${item.y - 17.5}" text-anchor="middle" font-size="9.5" font-weight="600" fill="${state.activeCountry === item.trackId ? '#F7F4EC' : '#1C1917'}">${itemTrack.label} · ${count}</text>
    </g>`;
  }).join('');
  const eraCount = data.eras.filter((item) => item.track === node.trackId).length;
  const bookCount = bookCountForTrack(node.trackId);
  return `<section class="panel"><div class="section-head"><div><p class="sub">Global Historical Atlas · 点击国家进入朝代与事件线</p><h2 class="section-title">全球地图模式（亚洲 · 欧洲 · 美洲）</h2></div><span class="meta">悬停查看书目，点击节点进入</span></div><div class="map-layout"><div class="map-svg"><svg viewBox="0 0 640 240">
    ${[48, 96, 144, 192].map((y) => `<line x1="0" y1="${y}" x2="640" y2="${y}" stroke="#1C1917" stroke-opacity="0.08" stroke-dasharray="4 4"></line>`).join('')}
    <path d="M55,75 Q115,42 195,62 Q225,85 190,132 Q165,155 135,148 Q105,120 55,75 Z" fill="#DFD8C8" stroke="#1C1917" stroke-opacity="0.16"></path>
    <path d="M165,158 Q205,165 225,205 Q195,232 172,222 Q158,192 165,158 Z" fill="#DFD8C8" stroke="#1C1917" stroke-opacity="0.16"></path>
    <path d="M272,62 Q365,38 515,62 Q555,95 528,148 Q465,172 415,152 Q365,140 315,136 Q275,125 272,62 Z" fill="#DFD8C8" stroke="#1C1917" stroke-opacity="0.16"></path>
    <path d="M285,152 Q335,148 358,185 Q332,224 295,216 Q278,186 285,152 Z" fill="#DFD8C8" stroke="#1C1917" stroke-opacity="0.16"></path>
    ${nodes}
  </svg></div><aside class="map-card"><div>${badge(node.trackId)}<p class="mono">${escapeHtml(node.regionTag)}</p><h3>${escapeHtml(track(node.trackId).label)}历史书脉</h3><p>${escapeHtml(node.summary)}</p><p class="mono">时期 ${eraCount} · 关联书目 ${bookCount}</p></div><button class="enter" data-action="select-country" data-id="${node.trackId}" data-from-map="1">进入 ${escapeHtml(track(node.trackId).label)} 朝代与事件线</button></aside></div></section>`;
}

function renderFilter() {
  const era = selectedEra();
  const active = track(state.activeCountry);
  const eras = countryEras().map((item, index) => {
    const on = item.id === era.id;
    return `${index ? '<span class="arrow">›</span>' : ''}<button class="era-btn" data-action="set-era" data-id="${item.id}" style="${on ? `border-color:${active.color};background:${active.bg}` : ''}"><strong>${escapeHtml(item.name)}</strong><span>${escapeHtml(item.span)}</span></button>`;
  }).join('');
  const bars = booksInEra(era).map((book) => {
    const total = Math.max(1, era.endYear - era.startYear);
    const start = Math.max(0, Math.min(92, ((book.yearRange[0] - era.startYear) / total) * 100));
    const width = Math.max(8, Math.min(100 - start, ((book.yearRange[1] - book.yearRange[0]) / total) * 100 || 8));
    return `<div class="span-row"><em>${escapeHtml(book.title)}</em><div class="track"><button class="span-bar" data-action="open-ming-reader" data-id="${book.id}" style="left:${start}%;width:${width}%;background:${book.spineColor}">${book.yearRange[0]}–${book.yearRange[1]} · ${escapeHtml(scopeMeta(book.scope).badge || '')}</button></div></div>`;
  }).join('');
  const panorama = panoramaBooks(era);
  const events = (era.events || []).map((event) => {
    const open = state.expandedEvents[event.id];
    const books = booksForEvent(era, event.id);
    const body = books.length
      ? `<div class="grid">${books.map(bookCard).join('')}</div>`
      : `<p class="empty">这一事件还没有对应的书。</p>`;
    return `<article class="event"><button class="event-head" data-action="toggle-event" data-id="${event.id}"><span><span class="count">${escapeHtml(event.year)}</span> <strong>${escapeHtml(event.title)}</strong> <span class="meta">关联 ${books.length} 部</span></span><span>${open ? '▴' : '▾'}</span></button>${open ? `<div class="event-body">${body}</div>` : ''}</article>`;
  }).join('');
  return `<section class="panel"><div class="section-head"><div class="chips">${badge(state.activeCountry)}<h2 class="section-title">${escapeHtml(active.label)} · ${state.activeCountry === 'china' ? '七个朝代' : '历史分期'}</h2></div><button class="text-btn" data-action="toggle-spans">${state.showSpanBars ? '隐藏书脉跨度条' : '显示书脉跨度条'}</button></div><div class="era-strip">${eras}</div>${state.showSpanBars ? `<div class="span-box"><header>书脉跨度条（${escapeHtml(era.name)}：${escapeHtml(era.span)}） · 一条书只覆盖它所写的年份</header>${bars || '<p class="empty">这一朝代还没有书目。</p>'}</div>` : ''}</section>
  <section class="shelf"><button class="shelf-head" data-action="toggle-panorama"><span><strong>${escapeHtml(era.name)} · 全朝代 / 长跨度书单</strong> <span class="count">${panorama.length} 部</span></span><span>${state.panoramaOpen ? '▴' : '▾'}</span></button>${state.panoramaOpen ? `<div class="shelf-body">${panorama.length ? `<div class="grid">${panorama.map(bookCard).join('')}</div>` : '<p class="empty">这一朝代还没有通代或长跨度的书。</p>'}</div>` : ''}</section>
  <section><div class="section-head"><h2 class="section-title">${escapeHtml(era.name)} · 历史事件与聚焦书目</h2><span class="meta">${escapeHtml(era.summary)}</span></div><div class="events">${events}</div></section>`;
}

function renderDrawer() {
  const book = data.books.find((item) => item.id === state.selectedBookId);
  if (!book || book.id !== CATALOG_BOOK_ID) return '';
  const era = eraById(book.primaryEraId);
  const linked = (era?.events || []).filter((event) => (book.eventIds || []).includes(event.id));
  const character = book.characters.find((item) => item.id === state.selectedCharId) || book.characters[0];
  const tabs = [
    ['background', '背景内容'],
    ['characters', '人物'],
    ['deeds', '事迹'],
  ].map(([id, label]) => `<button class="${state.drawerTab === id ? 'is-on' : ''}" data-action="set-tab" data-id="${id}">${label}</button>`).join('');
  let body = '';
  if (state.drawerTab === 'background') {
    body = `<div class="prose"><div class="mono">颗粒度：${escapeHtml(scopeMeta(book.scope).badge || '')} · 所写年份 ${book.yearRange[0]} – ${book.yearRange[1]}</div><p>${escapeHtml(book.background)}</p></div><div class="prose"><strong>关联历史事件</strong><div class="events-inline">${linked.map((event) => `<button class="char-btn" data-action="jump-event" data-era="${escapeHtml(book.primaryEraId)}" data-id="${escapeHtml(event.id)}">${escapeHtml(event.year)} · ${escapeHtml(event.title)}</button>`).join('')}</div></div>`;
  } else if (state.drawerTab === 'characters') {
    body = `<div class="chars">${book.characters.map((item) => `<button class="char-btn${item.id === character?.id ? ' is-on' : ''}" data-action="set-char" data-id="${escapeHtml(item.id)}">${escapeHtml(item.name)} · ${escapeHtml(item.role)}</button>`).join('')}</div>${character ? `<div class="person"><h3>${escapeHtml(character.name)}</h3><div class="meta">${escapeHtml(character.role)}</div><p>${escapeHtml(character.note)}</p></div>` : ''}`;
  } else {
    body = `<div class="deed-list">${book.deeds.map((deed) => `<article class="deed"><div class="section-head"><h4>${escapeHtml(deed.title)}</h4><span class="count">${escapeHtml(deed.year)}</span></div><p>${escapeHtml(deed.impact)}</p></article>`).join('')}</div>`;
  }
  return `<div class="overlay" data-action="close-drawer"><aside class="drawer" data-action="noop"><div class="drawer-top"><span class="chips">${badge(book.track)}<span class="count">${escapeHtml(scopeMeta(book.scope).badge || '')} · ${book.yearRange[0]}–${book.yearRange[1]}</span></span><button class="icon-btn" data-action="close-drawer" aria-label="关闭">×</button></div><div class="anchor-bar"><strong>${escapeHtml(book.historicalAnchor)}</strong><span><button class="jump-btn solid" data-action="open-ming-reader" data-id="${book.id}">进入阅读概览图</button><button class="jump-btn" data-action="jump-event" data-era="${escapeHtml(era.id)}" data-id="${escapeHtml(era.events[0].id)}">定位朝代</button></span></div><div class="book-head">${cover(book, true)}<div><h2>${escapeHtml(book.title)}</h2><p class="mono">${escapeHtml(book.originalTitle)}</p><p>${escapeHtml(book.author)} · 出版 ${escapeHtml(book.pubYear)}</p></div></div><div class="tabs">${tabs}</div><div class="drawer-body">${body}</div></aside></div>`;
}

function render() {
  const region = data.regions.find((item) => item.id === state.activeRegion) || data.regions[0];
  const regions = data.regions.map((item) => `<button class="chip${item.id === state.activeRegion ? ' is-on' : ''}" data-action="set-region" data-id="${item.id}">${escapeHtml(item.label)}</button>`).join('');
  const countries = region.countries.map((id) => {
    const item = track(id);
    const on = id === state.activeCountry;
    return `<button class="chip" data-action="select-country" data-id="${id}" style="${on ? `background:${item.color};border-color:${item.color};color:#F6F3EC` : ''}">${escapeHtml(item.label)}</button>`;
  }).join('');
  const scopes = data.scopes.map((item) => `<button class="chip scope${item.id === state.scopeFilter ? ' is-on' : ''}" data-action="set-scope" data-id="${item.id}">${escapeHtml(item.label)}</button>`).join('');
  const filters = state.viewMode === 'filter' ? `<div class="filter-row"><div class="chips"><span class="hint">区域</span>${regions}<span class="hint">国家</span>${countries}</div><div class="chips">${scopes}</div></div>` : '';
  document.querySelector('#app').innerHTML = `<header class="topbar"><div class="wrap"><div class="topbar-row"><div class="brand-lockup"><div class="mark">⊕</div><div><h1>BookMap · 历史书脉</h1></div></div><div class="tools"><div class="switch"><button class="${state.viewMode === 'filter' ? 'is-on' : ''}" data-action="set-mode" data-id="filter">筛选模式</button><button class="${state.viewMode === 'map' ? 'is-on' : ''}" data-action="set-mode" data-id="map">全球地图模式</button></div><label class="search"><span>⌕</span><input data-role="search" value="${escapeHtml(state.searchQuery)}" placeholder="搜索书名、锚点、作者"></label></div></div>${filters}</div></header><main class="wrap">${state.viewMode === 'map' ? renderMap() : renderFilter()}</main>${renderDrawer()}`;
  const input = document.querySelector('[data-role="search"]');
  if (input && document.activeElement?.dataset?.role !== 'search' && state.keepSearchFocus) {
    input.focus();
    const end = input.value.length;
    input.setSelectionRange(end, end);
  }
}

function onClick(event) {
  const action = event.target.closest('[data-action]');
  if (!action) return;
  const name = action.dataset.action;
  if (name === 'noop') {
    event.stopPropagation();
    return;
  }
  if (name === 'open-ming-reader') {
    location.hash = MING_READER_HASH;
    return;
  }
  if (name === 'close-drawer') {
    state.selectedBookId = null;
  } else if (name === 'set-mode') {
    state.viewMode = action.dataset.id;
  } else if (name === 'toggle-spans') {
    state.showSpanBars = !state.showSpanBars;
  } else if (name === 'toggle-panorama') {
    state.panoramaOpen = !state.panoramaOpen;
  } else if (name === 'set-region') {
    const region = data.regions.find((item) => item.id === action.dataset.id);
    if (region) selectCountry(region.countries[0]);
  } else if (name === 'select-country') {
    selectCountry(action.dataset.id, action.dataset.fromMap === '1');
  } else if (name === 'set-scope') {
    state.scopeFilter = action.dataset.id;
  } else if (name === 'set-era') {
    state.selectedEraId = action.dataset.id;
    const era = eraById(action.dataset.id);
    const eventId = era?.events?.[0]?.id;
    if (eventId) state.expandedEvents = { [eventId]: true };
  } else if (name === 'toggle-event') {
    const id = action.dataset.id;
    state.expandedEvents = { ...state.expandedEvents, [id]: !state.expandedEvents[id] };
  } else if (name === 'open-book') {
    state.selectedBookId = action.dataset.id;
    state.drawerTab = 'background';
    const book = data.books.find((item) => item.id === action.dataset.id);
    state.selectedCharId = book?.characters?.[0]?.id || null;
  } else if (name === 'set-tab') {
    state.drawerTab = action.dataset.id;
  } else if (name === 'set-char') {
    state.selectedCharId = action.dataset.id;
  } else if (name === 'jump-event') {
    const era = eraById(action.dataset.era);
    if (era) {
      selectCountry(era.track);
      state.selectedEraId = era.id;
      state.expandedEvents = { ...state.expandedEvents, [action.dataset.id]: true };
      state.viewMode = 'filter';
      state.selectedBookId = null;
    }
  }
  if (name !== 'noop' && name !== 'open-ming-reader') render();
}

export async function mountCatalog(root, options = {}) {
  let response;
  try {
    response = await fetch('data/chronoatlas.json');
    if (!response.ok) throw new Error(response.status);
    data = await response.json();
  } catch {
    root.innerHTML = '<p class="empty">书目读取失败</p>';
    return false;
  }
  if (!options.wasMounted) {
    root.addEventListener('click', onClick);
    root.addEventListener('input', (event) => {
      if (event.target.dataset.role !== 'search') return;
      state.searchQuery = event.target.value;
      state.keepSearchFocus = true;
      render();
      state.keepSearchFocus = false;
    });
    root.addEventListener('mouseover', (event) => {
      const node = event.target.closest?.('[data-from-map]');
      if (!node || node.dataset.id === state.hoveredTrack) return;
      state.hoveredTrack = node.dataset.id;
      if (state.viewMode === 'map') render();
    });
    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape' && state.selectedBookId) {
        state.selectedBookId = null;
        render();
      }
    });
  }
  render();
  return true;
}