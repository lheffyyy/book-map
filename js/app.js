export function parseHash(hash) {
  const raw = String(hash || '').replace(/^#/, '').replace(/^\/+/, '');
  if (!raw) return { bookId: null, reignId: null, personId: null };
  const [bookId, reignId, personId] = raw.split('/').filter(Boolean);
  return {
    bookId: bookId || null,
    reignId: reignId || null,
    personId: personId || null,
  };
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

function reignHref(book, reign) {
  return `#/${book.id}/${reign.id}`;
}

function personHref(book, reign, person) {
  return `#/${book.id}/${reign.id}/${person.id}`;
}

export function renderMessage(text) {
  return `<p class="message">${escapeHtml(text)}</p>`;
}

export function renderSidebar(books, activeId) {
  const links = books.map((book) => {
    const active = book.id === activeId ? ' is-active' : '';
    return `<a class="book-link${active}" href="#/${escapeHtml(book.id)}">${escapeHtml(book.title)}</a>`;
  }).join('');
  return `<aside class="sidebar"><div class="brand">阅读概览图</div><div class="sidebar-label">书籍</div>${links}</aside>`;
}

export function renderReignLine(book, reigns) {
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
  return `<section class="timeline">${cards}</section>`;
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
      <a class="crumb-back" href="#/${escapeHtml(book.id)}">返回主线</a>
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
      <a class="crumb-back" href="${reignHref(book, reign)}">返回这一朝</a>
      <span class="crumb-here">${escapeHtml(book.title)}<span class="crumb-sep">/</span>${escapeHtml(reign.eraName)}<span class="crumb-sep">/</span>${escapeHtml(person.name)}</span>
    </nav>
    ${relation}
    <h3>简介</h3>
    <p class="summary">${escapeHtml(person.summary)}</p>
  </section>`;
}

function shell(sidebar, main) {
  return `${sidebar}<main class="main">${main}</main>`;
}

function reignUrl(bookFile, reignId) {
  return `${bookFile.replace(/book\.json$/, '')}reigns/${reignId}.json`;
}

async function loadJson(url) {
  const response = await fetch(url);
  if (!response.ok) throw new Error(url);
  return response.json();
}

const viewState = { key: '', moreExpanded: false, selectedId: '' };

export async function draw(root) {
  let catalog;
  try {
    catalog = await loadJson('data/books.json');
  } catch {
    root.innerHTML = renderMessage('书目读取失败');
    return;
  }
  const books = catalog.books || [];
  const route = parseHash(location.hash);
  const bookId = route.bookId || books[0]?.id;
  if (!route.bookId && bookId) {
    location.hash = `#/${bookId}`;
    return;
  }
  const entry = books.find((book) => book.id === bookId);
  const sidebar = renderSidebar(books, bookId);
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
  if (!route.reignId) {
    const reigns = [];
    try {
      for (const id of book.reigns || []) reigns.push(await loadJson(reignUrl(entry.bookFile, id)));
    } catch {
      root.innerHTML = shell(sidebar, renderMessage('这部书还没有可读内容'));
      return;
    }
    root.innerHTML = shell(sidebar, renderReignLine(book, reigns));
    return;
  }
  if (!book.reigns?.includes(route.reignId)) {
    const reigns = [];
    for (const id of book.reigns || []) {
      try {
        reigns.push(await loadJson(reignUrl(entry.bookFile, id)));
      } catch {
        root.innerHTML = shell(sidebar, renderMessage('这部书还没有可读内容'));
        return;
      }
    }
    root.innerHTML = shell(sidebar, renderMessage(`找不到这一朝：${route.reignId}`) + renderReignLine(book, reigns));
    return;
  }
  const key = `${book.id}/${route.reignId}`;
  if (viewState.key !== key) {
    viewState.key = key;
    viewState.moreExpanded = false;
    viewState.selectedId = '';
  }
  let reign;
  try {
    reign = await loadJson(reignUrl(entry.bookFile, route.reignId));
  } catch {
    root.innerHTML = shell(sidebar, renderMessage('这部书还没有可读内容'));
    return;
  }
  if (!route.personId) {
    root.innerHTML = shell(sidebar, renderPeople(book, reign, viewState));
    return;
  }
  const person = (reign.people || []).find((item) => item.id === route.personId);
  if (!person) {
    root.innerHTML = shell(
      sidebar,
      renderMessage(`找不到这个人：${route.personId}`) + renderPeople(book, reign, viewState),
    );
    return;
  }
  root.innerHTML = shell(sidebar, renderPerson(book, reign, person));
}

function start() {
  const root = document.querySelector('#app');
  root.addEventListener('click', (event) => {
    const select = event.target.closest('[data-action="select-person"]');
    if (select) {
      const id = select.dataset.personId;
      viewState.selectedId = viewState.selectedId === id ? '' : id;
      draw(root);
      return;
    }
    const button = event.target.closest('[data-action="toggle-more"]');
    if (!button) return;
    viewState.moreExpanded = !viewState.moreExpanded;
    draw(root);
  });
  window.addEventListener('hashchange', () => draw(root));
  draw(root);
}

if (typeof document !== 'undefined') start();
