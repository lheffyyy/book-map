const CLASSIC_BOOK_ID = 'ming-those-things';

export function parseHash(hash) {
  const raw = String(hash || '').replace(/^#/, '').replace(/^\/+/, '');
  const parts = raw.split('/').filter(Boolean);
  const empty = {
    kind: null,
    lineId: null,
    eventId: null,
    bookId: null,
    segmentId: null,
    personId: null,
  };
  if (parts.length === 0 || parts[0] === 'atlas') return { ...empty, kind: 'atlas' };
  if (parts[0] === 'line') {
    return { ...empty, kind: 'line', lineId: parts[1] || null, eventId: parts[2] || null };
  }
  if (parts[0] === CLASSIC_BOOK_ID) {
    return {
      ...empty,
      kind: 'classic',
      bookId: CLASSIC_BOOK_ID,
      segmentId: parts[1] || null,
      personId: parts[2] || null,
    };
  }
  const bookParts = parts[0] === 'book' ? parts.slice(1) : parts;
  return {
    ...empty,
    kind: 'book',
    bookId: bookParts[0] || null,
    segmentId: bookParts[1] || null,
    personId: bookParts[2] || null,
  };
}

export function isClassicReaderRoute(hash) {
  const route = parseHash(hash);
  return route.kind === 'classic'
    || (route.kind === 'book' && route.bookId === CLASSIC_BOOK_ID);
}

export function partitionPeople(people) {
  return {
    core: people.filter((person) => person.core),
    more: people.filter((person) => !person.core),
  };
}

export function linkedEvents(person, events) {
  const byId = new Map(events.map((event) => [event.id, event]));
  const found = [];
  const missing = [];
  for (const id of person.eventIds || []) {
    if (byId.has(id)) found.push(byId.get(id));
    else missing.push(id);
  }
  return { found, missing };
}

export function escapeHtml(value) {
  return String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
}

function classicLinks(book) {
  return book.id === CLASSIC_BOOK_ID;
}

function reignHref(book, reign) {
  return classicLinks(book)
    ? `#/${book.id}/${reign.id}`
    : `#/book/${book.id}/${reign.id}`;
}

function personHref(book, reign, person) {
  return classicLinks(book)
    ? `#/${book.id}/${reign.id}/${person.id}`
    : `#/book/${book.id}/${reign.id}/${person.id}`;
}

function lineBack(line) {
  if (!line) return '';
  return `<nav class="crumb" aria-label="位置"><a class="crumb-back" href="#/line/${escapeHtml(line.id)}">返回${escapeHtml(line.title)}</a></nav>`;
}

export function renderMessage(text) {
  return `<p class="message">${escapeHtml(text)}</p>`;
}

export function renderSidebar(lines, activeLineId) {
  const links = (lines || []).map((line) => {
    const active = line.id === activeLineId ? ' is-active' : '';
    return `<a class="book-link${active}" href="#/line/${escapeHtml(line.id)}">${escapeHtml(line.title)}</a>`;
  }).join('');
  return `<aside class="sidebar"><div class="brand">阅读概览图</div><div class="sidebar-label">历史线</div>${links}</aside>`;
}

export function renderBookSidebar(books, activeId) {
  const links = (books || []).map((book) => {
    const active = book.id === activeId ? ' is-active' : '';
    const href = book.id === CLASSIC_BOOK_ID ? `#/${book.id}` : `#/book/${book.id}`;
    return `<a class="book-link${active}" href="${href}">${escapeHtml(book.title)}</a>`;
  }).join('');
  return `<aside class="sidebar"><div class="brand">阅读概览图</div><div class="sidebar-label">书籍</div>${links}<a class="book-link atlas-back" href="#/atlas">返回历史书脉</a></aside>`;
}

export function renderReignLine(book, reigns, options = {}) {
  const cards = reigns.map((reign) => {
    const events = (reign.events || []).map((event) => (
      `<li><strong>${escapeHtml(event.title)}</strong><span>${escapeHtml(event.summary)}</span></li>`
    )).join('');
    const famous = (reign.people || []).filter((person) => person.core).map((person) => (
      `<a href="${personHref(book, reign, person)}">${escapeHtml(person.name)}</a>`
    )).join('、');
    const portrait = reign.portrait
      ? `<img class="portrait" src="${escapeHtml(reign.portrait)}" alt="${escapeHtml(reign.emperor)}像">`
      : '';
    return `<article class="timeline-item">
      <div class="timeline-marker"></div>
      <div class="timeline-side">
        ${portrait}
        <h2><a href="${reignHref(book, reign)}">${escapeHtml(reign.eraName)} · ${escapeHtml(reign.emperor)}</a></h2>
        <p class="lifespan">生卒 ${escapeHtml(reign.lifespan || '')}</p>
        <p class="years">在位 ${escapeHtml(reign.years || '')}</p>
        <p class="famous"><span>著名人物</span>${famous}</p>
      </div>
      <div class="timeline-main">
        <h3>人物小结</h3>
        <p class="biography">${escapeHtml(reign.biography || '')}</p>
        <h3>大事记</h3>
        <ul class="events">${events}</ul>
      </div>
    </article>`;
  }).join('');
  return `${lineBack(options.line)}<section class="timeline">${cards}</section>`;
}

export function renderHistoryLine(line, events, options = {}) {
  const items = (events || []).map((event) => {
    const books = (event.books || []).map((book) => (
      `<a class="placed-book" href="${escapeHtml(book.href)}"><strong>${escapeHtml(book.title)}</strong><span>所写 ${escapeHtml(book.years || '')}</span><span>写作 ${escapeHtml(book.written || '')}</span><span>${escapeHtml(book.summary || '')}</span></a>`
    )).join('');
    return `<article class="timeline-item">
      <div class="timeline-marker"></div>
      <div class="timeline-side">
        <h2><a href="#/line/${escapeHtml(line.id)}/${escapeHtml(event.id)}">${escapeHtml(event.title)}</a></h2>
        <p class="years">${escapeHtml(event.years || '')}</p>
      </div>
      <div class="timeline-main">
        <p>${escapeHtml(event.summary || '')}</p>
        <div class="placed-books">${books || renderMessage('这一事件还没有对应的书')}</div>
      </div>
    </article>`;
  }).join('');
  const intro = line.intro ? `<p class="line-intro">${escapeHtml(line.intro)}</p>` : '';
  return `${options.focused ? lineBack(line) : ''}<header class="line-head"><h1>${escapeHtml(line.title)}</h1><p class="years">${escapeHtml(line.span || '')}</p></header>${intro}<section class="timeline">${items}</section>`;
}

export function renderBookCard(book, placement, line, eventLinks) {
  const links = (eventLinks || []).map((event) => (
    `<a class="placed-book" href="${escapeHtml(event.href)}">${escapeHtml(event.title)}</a>`
  )).join('');
  return `${lineBack(line)}<article class="book-card">
    <h1>${escapeHtml(book.title)}</h1>
    <p class="meta">${escapeHtml(book.author || '')}</p>
    <p class="meta">所写 ${escapeHtml(placement?.years || '')}</p>
    <p class="meta">写作 ${escapeHtml(placement?.written || '')}</p>
    <p>${escapeHtml(placement?.summary || '')}</p>
    <h2>对应的历史事件</h2>
    <div class="placed-books">${links || renderMessage('还没有挂到历史事件上')}</div>
  </article>`;
}

export function renderSegments(book, segments, options = {}) {
  const cards = (segments || []).map((segment) => {
    const events = (segment.events || []).map((event) => (
      `<li><strong>${escapeHtml(event.title)}</strong><span>${escapeHtml(event.summary)}</span></li>`
    )).join('');
    const people = (segment.people || []).filter((person) => person.core).map((person) => (
      `<a href="${personHref(book, segment, person)}">${escapeHtml(person.name)}</a>`
    )).join('、');
    return `<article class="timeline-item">
      <div class="timeline-marker"></div>
      <div class="timeline-side">
        <h2><a href="#/book/${escapeHtml(book.id)}/${escapeHtml(segment.id)}">${escapeHtml(segment.title)}</a></h2>
        <p class="years">${escapeHtml(segment.timeLabel || '')}</p>
        <p class="famous"><span>人物</span>${people}</p>
      </div>
      <div class="timeline-main">
        <p class="biography">${escapeHtml(segment.summary || '')}</p>
        <h3>大事记</h3>
        <ul class="events">${events}</ul>
      </div>
    </article>`;
  }).join('');
  return `${lineBack(options.line)}<header class="line-head"><h1>${escapeHtml(book.title)}</h1></header><section class="timeline">${cards}</section>`;
}

const FACTION_COLORS = ['#8c3a2f', '#2f5d50', '#3d4f7c', '#8a5a2a', '#6b4c7a', '#3f6f8c'];

function factionColor(factions, name) {
  const index = Math.max(0, factions.indexOf(name));
  return FACTION_COLORS[index % FACTION_COLORS.length];
}

function visiblePeople(reign, moreExpanded) {
  const groups = partitionPeople(reign.people || []);
  return {
    groups,
    visible: moreExpanded ? [...groups.core, ...groups.more] : groups.core,
  };
}

const RANK_TITLES = {
  1: '宗藩后宫',
  2: '内阁辅臣',
  3: '部院大臣',
  4: '内廷军将',
};

function personCard(reign, person) {
  const deeds = linkedEvents(person, reign.events || []).found;
  const deedMarkup = deeds.length
    ? deeds.map((event) => `<li><strong>${escapeHtml(event.title)}</strong><span>${escapeHtml(event.summary)}</span></li>`).join('')
    : `<li>没有与大事记相连的记录</li>`;
  const impact = person.impact
    ? `<h4>对政局的影响</h4><p>${escapeHtml(person.impact)}</p>`
    : '';
  return `<article class="minister-card">
    <h3>${escapeHtml(person.name)}</h3>
    <p class="faction">${escapeHtml(person.office || '')} · ${escapeHtml(person.faction || '')}</p>
    <p>${escapeHtml(person.summary || '')}</p>
    <h4>主要事迹</h4>
    <ul class="events">${deedMarkup}</ul>
    ${impact}
  </article>`;
}

export function renderPeople(book, reign, options = {}) {
  const { moreExpanded = false, selectedId = '' } = options;
  const { groups, visible } = visiblePeople(reign, moreExpanded);
  const factions = [...new Set(visible.map((person) => person.faction || '未分党派'))];
  const ranks = [...new Set(visible.map((person) => person.rank || 4))].sort((a, b) => a - b);
  const levels = ranks.map((rank) => {
    const boxes = visible.filter((person) => (person.rank || 4) === rank).map((person) => {
      const selected = person.id === selectedId ? ' is-selected' : '';
      const color = factionColor(factions, person.faction || '未分党派');
      return `<li class="org-person">
        <button type="button" class="org-box${selected}" data-action="select-person" data-person-id="${escapeHtml(person.id)}" style="box-shadow: inset 4px 0 0 ${color}">
          ${escapeHtml(person.name)}
          <small>${escapeHtml(person.office || person.faction || '')}</small>
        </button>
      </li>`;
    }).join('');
    return `<div class="org-level">
      <div class="org-stem"><span>${escapeHtml(RANK_TITLES[rank] || '其他')}</span></div>
      <ul class="org-tree">${boxes}</ul>
    </div>`;
  }).join('');
  const selected = visible.find((person) => person.id === selectedId);
  const card = selected ? personCard(reign, selected) : '';
  const toggle = groups.more.length
    ? `<button type="button" data-action="toggle-more">${moreExpanded ? '收起更多人物' : '更多人物'}</button>`
    : '';
  const empty = groups.core.length === 0 ? renderMessage('这一朝还没有核心人物') : '';
  const legend = factions.map((faction) => (
    `<li><i style="background:${factionColor(factions, faction)}"></i>${escapeHtml(faction)}</li>`
  )).join('');
  return `<section class="people-view">
    <nav class="crumb" aria-label="位置">
      <a class="crumb-back" href="${classicLinks(book) ? `#/${book.id}` : `#/book/${book.id}`}">返回主线</a>
      <span class="crumb-here">${escapeHtml(book.title)}<span class="crumb-sep">/</span>${escapeHtml(reign.eraName)}</span>
    </nav>
    <div class="org">
      <div class="org-box is-emperor">${escapeHtml(reign.eraName)} · ${escapeHtml(reign.emperor)}<small>皇帝</small></div>
      ${levels}
    </div>
    <ul class="legend">${legend}</ul>
    ${toggle}
    ${empty}
    <div class="ministers">${card}</div>
  </section>`;
}

export function renderPerson(book, reign, person) {
  const links = linkedEvents(person, reign.events || []);
  const events = links.found.map((event) => (
    `<article class="event-card"><h3>${escapeHtml(event.title)}</h3><p>${escapeHtml(event.summary)}</p></article>`
  )).join('');
  const relation = links.found.length
    ? `<div class="relation"><div class="person-name">${escapeHtml(person.name)}</div><div class="relation-line"></div><div class="event-list">${events}</div></div>`
    : `<div class="person-name">${escapeHtml(person.name)}</div>${renderMessage('没有与大事记相连的记录')}`;
  return `<section class="person-view">
    <nav class="crumb" aria-label="位置">
      <a class="crumb-back" href="${reignHref(book, reign)}">${reign.eraName ? '返回这一朝' : '返回这一段'}</a>
      <span class="crumb-here">${escapeHtml(book.title)}<span class="crumb-sep">/</span>${escapeHtml(reign.eraName || reign.title || '')}<span class="crumb-sep">/</span>${escapeHtml(person.name)}</span>
    </nav>
    ${relation}
    <h3>简介</h3>
    <p class="summary">${escapeHtml(person.summary)}</p>
  </section>`;
}

function shell(sidebar, main) {
  return `${sidebar}<main class="main">${main}</main>`;
}

function classicFrame(book, main) {
  return `<div class="ming-reader">
    <header class="reader-topbar">
      <div class="wrap reader-topbar-row">
        <a class="reader-back" href="#/atlas">返回历史书脉</a>
        <span class="reader-title">${escapeHtml(book.title)}</span>
      </div>
    </header>
    <main class="reader-main wrap">${main}</main>
  </div>`;
}

function pageLayout(sidebar, book, main, options = {}) {
  if (options.classic) return classicFrame(book, main);
  return shell(sidebar, main);
}

function reignUrl(bookFile, reignId) {
  return `${bookFile.replace(/book\.json$/, '')}reigns/${reignId}.json`;
}

function segmentUrl(bookFile, segmentId) {
  return `${bookFile.replace(/book\.json$/, '')}segments/${segmentId}.json`;
}

async function loadJson(url) {
  const response = await fetch(url);
  if (!response.ok) throw new Error(url);
  return response.json();
}

const viewState = { key: '', moreExpanded: false, selectedId: '' };

function attachBooks(line, events, placements) {
  return events.map((event) => {
    const books = placements
      .filter((item) => item.lineId === line.id && (item.eventIds || []).includes(event.id))
      .map((item) => ({
        id: item.bookId,
        title: item.title || item.bookId,
        href: item.linkSegments ? `#/book/${item.bookId}/${event.id}` : `#/book/${item.bookId}`,
        years: item.linkSegments ? event.years : item.years,
        written: item.written,
        summary: item.linkSegments ? '进入这一朝的人物和大事' : item.summary,
      }));
    return { ...event, books };
  });
}

async function loadLineEvents(line, bookCatalog) {
  if (line.eventsFromBook) {
    const entry = (bookCatalog.books || []).find((book) => book.id === line.eventsFromBook);
    if (!entry) throw new Error(line.eventsFromBook);
    const book = await loadJson(entry.bookFile);
    const reigns = [];
    for (const id of book.reigns || []) reigns.push(await loadJson(reignUrl(entry.bookFile, id)));
    return reigns.map((reign) => ({
      id: reign.id,
      title: `${reign.eraName} · ${reign.emperor}`,
      years: reign.years,
      summary: reign.biography,
    }));
  }
  const events = [];
  for (const id of line.events || []) {
    events.push(await loadJson(`data/lines/${line.id}/events/${id}.json`));
  }
  return events;
}

export async function draw(root) {
  let lineCatalog;
  let bookCatalog;
  let placementDoc;
  try {
    [lineCatalog, bookCatalog, placementDoc] = await Promise.all([
      loadJson('data/lines.json'),
      loadJson('data/books.json'),
      loadJson('data/placements.json'),
    ]);
  } catch {
    root.innerHTML = renderMessage('书目读取失败');
    return;
  }
  const lines = lineCatalog.lines || [];
  const books = bookCatalog.books || [];
  const placements = (placementDoc.placements || []).map((item) => ({
    ...item,
    title: books.find((book) => book.id === item.bookId)?.title || item.bookId,
  }));
  const route = parseHash(location.hash);
  if (!route.kind) {
    location.hash = '#/line/china';
    return;
  }
  if (route.kind === 'line') {
    const entry = lines.find((line) => line.id === route.lineId);
    const sidebar = renderSidebar(lines, route.lineId);
    if (!entry) {
      root.innerHTML = shell(sidebar, renderMessage('这条历史线还没有内容'));
      return;
    }
    let line;
    let events;
    try {
      line = await loadJson(entry.file);
      events = attachBooks(line, await loadLineEvents(line, bookCatalog), placements);
    } catch {
      root.innerHTML = shell(sidebar, renderMessage('这条历史线还没有内容'));
      return;
    }
    if (route.eventId && !events.some((event) => event.id === route.eventId)) {
      root.innerHTML = shell(
        sidebar,
        renderMessage(`找不到这一事件：${route.eventId}`) + renderHistoryLine(line, events),
      );
      return;
    }
    const visible = route.eventId ? events.filter((event) => event.id === route.eventId) : events;
    root.innerHTML = shell(sidebar, renderHistoryLine(line, visible, { focused: Boolean(route.eventId) }));
    return;
  }

  const placement = placements.find((item) => item.bookId === route.bookId);
  const sidebar = renderSidebar(lines, placement?.lineId);
  const entry = books.find((book) => book.id === route.bookId);
  if (!entry) {
    root.innerHTML = shell(sidebar, renderMessage('这部书还没有可读内容'));
    return;
  }
  let book;
  try {
    book = await loadJson(entry.bookFile);
  } catch {
    root.innerHTML = shell(sidebar, renderMessage('这部书还没有可读内容'));
    return;
  }
  const lineEntry = lines.find((line) => line.id === placement?.lineId);
  let line = null;
  if (lineEntry) {
    try {
      line = await loadJson(lineEntry.file);
    } catch {
      line = null;
    }
  }
  if (Array.isArray(book.reigns)) {
    await drawReignBook(root, sidebar, book, entry, route, line);
    return;
  }
  if (Array.isArray(book.segments)) {
    await drawSegmentBook(root, sidebar, book, entry, route, line);
    return;
  }
  let eventLinks = [];
  if (line && placement) {
    try {
      const events = await loadLineEvents(line, bookCatalog);
      eventLinks = placement.eventIds.map((id) => {
        const event = events.find((item) => item.id === id);
        return event ? { id, title: event.title, href: `#/line/${line.id}/${id}` } : null;
      }).filter(Boolean);
    } catch {
      eventLinks = [];
    }
  }
  root.innerHTML = shell(sidebar, renderBookCard(book, placement, line, eventLinks));
}

async function drawReignBook(root, sidebar, book, entry, route, line, options = {}) {
  const layout = (main) => pageLayout(sidebar, book, main, options);
  const loadReigns = async () => {
    const reigns = [];
    for (const id of book.reigns || []) reigns.push(await loadJson(reignUrl(entry.bookFile, id)));
    return reigns;
  };
  if (!route.segmentId) {
    try {
      root.innerHTML = layout(renderReignLine(book, await loadReigns(), { line: options.classic ? null : line }));
    } catch {
      root.innerHTML = layout(renderMessage('这部书还没有可读内容'));
    }
    return;
  }
  if (!book.reigns?.includes(route.segmentId)) {
    try {
      root.innerHTML = layout(
        renderMessage(`找不到这一朝：${route.segmentId}`) + renderReignLine(book, await loadReigns(), { line: options.classic ? null : line }),
      );
    } catch {
      root.innerHTML = layout(renderMessage('这部书还没有可读内容'));
    }
    return;
  }
  const key = `${book.id}/${route.segmentId}`;
  if (viewState.key !== key) {
    viewState.key = key;
    viewState.moreExpanded = false;
    viewState.selectedId = '';
  }
  let reign;
  try {
    reign = await loadJson(reignUrl(entry.bookFile, route.segmentId));
  } catch {
    root.innerHTML = layout(renderMessage('这部书还没有可读内容'));
    return;
  }
  if (!route.personId) {
    root.innerHTML = layout(renderPeople(book, reign, viewState));
    return;
  }
  const person = (reign.people || []).find((item) => item.id === route.personId);
  if (!person) {
    root.innerHTML = layout(
      renderMessage(`找不到这个人：${route.personId}`) + renderPeople(book, reign, viewState),
    );
    return;
  }
  root.innerHTML = layout(renderPerson(book, reign, person));
}

async function drawSegmentBook(root, sidebar, book, entry, route, line) {
  const loadSegments = async (ids) => {
    const segments = [];
    for (const id of ids) segments.push(await loadJson(segmentUrl(entry.bookFile, id)));
    return segments;
  };
  if (!route.segmentId) {
    try {
      root.innerHTML = shell(sidebar, renderSegments(book, await loadSegments(book.segments || []), { line }));
    } catch {
      root.innerHTML = shell(sidebar, renderMessage('这部书还没有可读内容'));
    }
    return;
  }
  if (!book.segments?.includes(route.segmentId)) {
    try {
      root.innerHTML = shell(
        sidebar,
        renderMessage(`找不到这一段：${route.segmentId}`) + renderSegments(book, await loadSegments(book.segments || []), { line }),
      );
    } catch {
      root.innerHTML = shell(sidebar, renderMessage('这部书还没有可读内容'));
    }
    return;
  }
  let segment;
  try {
    segment = await loadJson(segmentUrl(entry.bookFile, route.segmentId));
  } catch {
    root.innerHTML = shell(sidebar, renderMessage('这部书还没有可读内容'));
    return;
  }
  if (!route.personId) {
    root.innerHTML = shell(sidebar, renderSegments(book, [segment], { line }));
    return;
  }
  const person = (segment.people || []).find((item) => item.id === route.personId);
  if (!person) {
    root.innerHTML = shell(
      sidebar,
      renderMessage(`找不到这个人：${route.personId}`) + renderSegments(book, [segment], { line }),
    );
    return;
  }
  root.innerHTML = shell(sidebar, renderPerson(book, segment, person));
}

function onClassicClick(event, root, drawFn) {
  const select = event.target.closest('[data-action="select-person"]');
  if (select) {
    const id = select.dataset.personId;
    viewState.selectedId = viewState.selectedId === id ? '' : id;
    drawFn(root);
    return true;
  }
  const button = event.target.closest('[data-action="toggle-more"]');
  if (!button) return false;
  viewState.moreExpanded = !viewState.moreExpanded;
  drawFn(root);
  return true;
}

export async function drawClassic(root) {
  const raw = String(location.hash || '').replace(/^#/, '').replace(/^\/+/, '');
  if (raw.startsWith('book/ming-those-things')) {
    location.hash = `#/${raw.replace(/^book\//, '')}`;
    return;
  }
  let catalog;
  try {
    catalog = await loadJson('data/books.json');
  } catch {
    root.innerHTML = renderMessage('书目读取失败');
    return;
  }
  const books = catalog.books || [];
  const entry = books.find((book) => book.id === CLASSIC_BOOK_ID);
  const route = parseHash(location.hash);
  if (!entry) {
    root.innerHTML = classicFrame({ title: '明朝那些事儿' }, renderMessage('这部书还没有可读内容'));
    return;
  }
  let book;
  try {
    book = await loadJson(entry.bookFile);
  } catch {
    root.innerHTML = classicFrame({ title: '《明朝那些事儿》' }, renderMessage('这部书还没有可读内容'));
    return;
  }
  const classicRoute = {
    bookId: CLASSIC_BOOK_ID,
    segmentId: route.segmentId,
    personId: route.personId,
  };
  await drawReignBook(root, null, book, entry, classicRoute, null, { classic: true });
}

export async function mountClassicReader(root, options = {}) {
  const draw = () => drawClassic(root);
  if (!options.wasMounted) {
    root.addEventListener('click', (event) => {
      if (onClassicClick(event, root, draw)) return;
    });
  }
  await draw();
  return true;
}
