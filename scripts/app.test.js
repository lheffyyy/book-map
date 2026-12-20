import assert from 'node:assert/strict';
import test from 'node:test';
import {
  linkedEvents,
  parseHash,
  partitionPeople,
  renderBookCard,
  renderHistoryLine,
  renderPeople,
  renderPerson,
  renderReignLine,
  renderSegments,
  renderSidebar,
} from '../js/app.js';

const book = { id: 'ming-those-things', title: '明朝那些事儿' };
const reign = {
  id: 'yongle',
  eraName: '永乐',
  emperor: '朱棣',
  years: '1402–1424',
  lifespan: '1360–1424',
  portrait: 'images/emperors/yongle.jpg',
  biography: '迁都并派出船队。',
  events: [
    { id: 'jingnan', title: '靖难', summary: '从北平起兵夺取皇位。' },
    { id: 'voyages', title: '下西洋', summary: '船队多次远航。' },
  ],
  people: [
    {
      id: 'zheng-he',
      name: '郑和',
      core: true,
      faction: '内廷宦官',
      office: '内官监太监',
      rank: 4,
      summary: '率领船队远航。',
      impact: '远航没有变成永久的海外机构。',
      eventIds: ['voyages', 'missing-event'],
      relatesTo: [{ id: 'yao', kind: 'ally' }],
    },
    {
      id: 'yao',
      name: '姚广孝',
      core: true,
      faction: '靖难谋臣',
      office: '僧录司左善世',
      rank: 2,
      summary: '参与起兵谋划。',
      impact: '帮助朱棣下决心起兵。',
      eventIds: ['jingnan'],
      relatesTo: [{ id: 'zheng-he', kind: 'ally' }],
    },
    {
      id: 'hu',
      name: '胡濙',
      core: false,
      faction: '内阁文臣',
      summary: '后来才展开的人物。',
      impact: '',
      eventIds: [],
      relatesTo: [],
    },
  ],
};

test('parseHash reads a history line and a book', () => {
  assert.deepEqual(parseHash(''), {
    kind: 'atlas',
    lineId: null,
    eventId: null,
    bookId: null,
    segmentId: null,
    personId: null,
  });
  assert.deepEqual(parseHash('#/atlas'), {
    kind: 'atlas',
    lineId: null,
    eventId: null,
    bookId: null,
    segmentId: null,
    personId: null,
  });
  assert.deepEqual(parseHash('#/ming-those-things/yongle/zheng-he'), {
    kind: 'classic',
    lineId: null,
    eventId: null,
    bookId: 'ming-those-things',
    segmentId: 'yongle',
    personId: 'zheng-he',
  });
});

test('partitionPeople keeps core people ahead of the rest', () => {
  const groups = partitionPeople(reign.people);
  assert.deepEqual(groups.core.map((person) => person.id), ['zheng-he', 'yao']);
  assert.deepEqual(groups.more.map((person) => person.id), ['hu']);
});

test('linkedEvents skips unknown event ids', () => {
  const links = linkedEvents(reign.people[0], reign.events);
  assert.deepEqual(links.found.map((event) => event.id), ['voyages']);
  assert.deepEqual(links.missing, ['missing-event']);
});

test('reign line is a vertical timeline with portrait, lifespan, and famous people', () => {
  const html = renderReignLine(book, [reign]);
  assert.match(html, /class="timeline"/);
  assert.match(html, /class="timeline-side"/);
  assert.match(html, /class="timeline-main"/);
  assert.match(html, /images\/emperors\/yongle\.jpg/);
  assert.match(html, /1360–1424/);
  assert.match(html, /人物小结/);
  assert.match(html, /郑和/);
  assert.match(html, /姚广孝/);
  assert.doesNotMatch(html, /胡濙/);
  assert.match(html, /迁都并派出船队/);
  assert.match(html, /下西洋/);
  assert.match(html, /船队多次远航/);
  assert.match(html, /#\/ming-those-things\/yongle/);
});

test('ming timeline links back to the china line', () => {
  const html = renderReignLine(book, [reign], { line: { id: 'china', title: '中国' } });
  assert.match(html, /href="#\/line\/china"/);
  assert.match(html, /返回中国/);
});

test('people view is a rank hierarchy and hides cards until a person is chosen', () => {
  const html = renderPeople(book, reign, { moreExpanded: false, selectedId: '' });
  assert.match(html, /class="org"/);
  assert.match(html, /朱棣/);
  assert.match(html, /郑和/);
  assert.match(html, /姚广孝/);
  assert.match(html, /内官监太监/);
  assert.match(html, /内阁辅臣/);
  assert.match(html, /data-person-id="zheng-he"/);
  assert.doesNotMatch(html, /主要事迹/);
  assert.doesNotMatch(html, /胡濙/);
  assert.match(html, /更多人物/);
  assert.match(html, /返回主线/);
});

test('selecting a person shows only that introduction card', () => {
  const html = renderPeople(book, reign, { moreExpanded: false, selectedId: 'zheng-he' });
  assert.equal((html.match(/主要事迹/g) || []).length, 1);
  assert.match(html, /is-selected/);
  assert.match(html, /下西洋/);
  assert.match(html, /对政局的影响/);
  assert.match(html, /远航没有变成永久的海外机构/);
  assert.match(html, /姚广孝/);
});

test('expanded people view includes non-core people without changing links', () => {
  const html = renderPeople(book, reign, { moreExpanded: true });
  assert.match(html, /胡濙/);
  assert.match(html, /href="#\/ming-those-things"/);
  assert.match(html, /永乐/);
  assert.doesNotMatch(html, /more=/);
});

test('person view places the person beside linked events', () => {
  const html = renderPerson(book, reign, reign.people[0]);
  assert.match(html, /class="person-name"/);
  assert.match(html, /郑和/);
  assert.match(html, /下西洋/);
  assert.match(html, /率领船队远航/);
  assert.doesNotMatch(html, /missing-event/);
});

test('person view explains a missing link', () => {
  const html = renderPerson(book, reign, reign.people[2]);
  assert.match(html, /没有与大事记相连的记录/);
});

test('sidebar switches china, america, and europe', () => {
  const html = renderSidebar(
    [
      { id: 'china', title: '中国' },
      { id: 'america', title: '美国' },
      { id: 'europe', title: '欧洲' },
    ],
    'europe',
  );
  assert.match(html, /href="#\/line\/china"/);
  assert.match(html, /href="#\/line\/america"/);
  assert.match(html, /href="#\/line\/europe"[^>]*class="book-link is-active"|class="book-link is-active"[^>]*href="#\/line\/europe"/);
  assert.match(html, /历史线/);
});

test('history line lists events and the books placed on them', () => {
  const html = renderHistoryLine(
    { id: 'europe', title: '欧洲', span: '1805–1878', intro: '十九世纪的俄国。' },
    [{
      id: '1812-russia',
      title: '拿破仑侵俄',
      years: '1812',
      summary: '法军进入俄国。',
      books: [{
        id: 'war-and-peace',
        title: '战争与和平',
        href: '#/book/war-and-peace',
        years: '1805–1820',
        written: '1863–1869',
        summary: '写这场战争里的贵族。',
      }],
    }, {
      id: 'decembrists',
      title: '十二月党人',
      years: '1825',
      summary: '贵族军官起事失败。',
      books: [],
    }],
  );
  assert.match(html, /十九世纪的俄国/);
  assert.match(html, /拿破仑侵俄/);
  assert.match(html, /href="#\/line\/europe\/1812-russia"/);
  assert.match(html, /href="#\/book\/war-and-peace"/);
  assert.match(html, /1863–1869/);
  assert.match(html, /这一事件还没有对应的书/);
});

test('a focused event links back to its line', () => {
  const html = renderHistoryLine(
    { id: 'europe', title: '欧洲', span: '1805–1878' },
    [{
      id: '1812-russia',
      title: '拿破仑侵俄',
      years: '1812',
      summary: '法军进入俄国。',
      books: [],
    }],
    { focused: true },
  );
  assert.match(html, /href="#\/line\/europe"/);
  assert.match(html, /返回欧洲/);
});

test('a book without segments shows a card back to its events', () => {
  const html = renderBookCard(
    { id: 'anna-karenina', title: '安娜·卡列尼娜', author: '列夫·托尔斯泰' },
    { years: '1870年代', written: '1875–1877', summary: '改革之后的俄国社会。' },
    { id: 'europe', title: '欧洲' },
    [{ id: 'emancipation', title: '农奴制改革', href: '#/line/europe/emancipation' }],
  );
  assert.match(html, /列夫·托尔斯泰/);
  assert.match(html, /1875–1877/);
  assert.match(html, /href="#\/line\/europe"/);
  assert.match(html, /返回欧洲/);
  assert.match(html, /href="#\/line\/europe\/emancipation"/);
  assert.match(html, /农奴制改革/);
});

test('generic book links a person to an event', () => {
  const segment = {
    id: 'borodino',
    title: '博罗季诺',
    timeLabel: '1812',
    summary: '莫斯科前方的会战。',
    events: [{ id: 'borodino', title: '博罗季诺', summary: '双方伤亡都很大。' }],
    people: [{
      id: 'kutuzov',
      name: '库图佐夫',
      core: true,
      summary: '俄军统帅。',
      eventIds: ['borodino'],
    }],
  };
  const html = renderSegments(
    { id: 'war-and-peace', title: '战争与和平' },
    [segment],
    { line: { id: 'europe', title: '欧洲' } },
  );
  assert.match(html, /href="#\/book\/war-and-peace\/borodino\/kutuzov"/);
  assert.match(html, /博罗季诺/);
  assert.match(html, /href="#\/line\/europe"/);
  const person = renderPerson(
    { id: 'war-and-peace', title: '战争与和平' },
    segment,
    segment.people[0],
  );
  assert.match(person, /库图佐夫/);
  assert.match(person, /返回这一段/);
  assert.match(person, /href="#\/book\/war-and-peace\/borodino"/);
});
