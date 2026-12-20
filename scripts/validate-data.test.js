import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { MING_REIGN_ORDER, validateData } from './validate-data.js';

function writeJson(file, value) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, JSON.stringify(value));
}

function minimalReign(id) {
  return {
    id,
    eraName: id,
    emperor: '某帝',
    years: '1–2',
    lifespan: '1328–1398',
    portrait: `images/emperors/${id}.jpg`,
    biography: '在位期间的生平。',
    events: [{ id: 'event-1', title: '一件大事', summary: '这件事的摘要。' }],
    people: [
      {
        id: 'person-1',
        name: '某人',
        core: true,
        summary: '这个人的简介。',
        eventIds: ['event-1'],
      },
    ],
  };
}

function writeCatalog(root, reignIds, bookId = 'sample-book') {
  const bookFile = 'data/books/sample/book.json';
  writeJson(path.join(root, 'data/books.json'), {
    books: [{ id: bookId, title: '样例', bookFile }],
  });
  writeJson(path.join(root, bookFile), {
    id: bookId,
    title: '样例',
    reigns: reignIds,
  });
  for (const id of reignIds) {
    const reign = minimalReign(id);
    writeJson(path.join(root, 'data/books/sample/reigns', `${id}.json`), reign);
    const portrait = path.join(root, reign.portrait);
    fs.mkdirSync(path.dirname(portrait), { recursive: true });
    fs.writeFileSync(portrait, 'img');
  }
}

test('accepts a catalog whose reign files match the book order', () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'book-map-'));
  writeCatalog(root, ['alpha', 'beta']);
  const result = validateData(root);
  assert.equal(result.ok, true, result.errors.join('\n'));
});

test('rejects a missing reign file', () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'book-map-'));
  writeCatalog(root, ['alpha']);
  fs.unlinkSync(path.join(root, 'data/books/sample/reigns/alpha.json'));
  const result = validateData(root);
  assert.equal(result.ok, false);
  assert.match(result.errors.join('\n'), /alpha/);
});

test('rejects a core person with no linked events', () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'book-map-'));
  writeCatalog(root, ['alpha']);
  const reignPath = path.join(root, 'data/books/sample/reigns/alpha.json');
  const reign = JSON.parse(fs.readFileSync(reignPath, 'utf8'));
  reign.people[0].eventIds = [];
  writeJson(reignPath, reign);
  const result = validateData(root);
  assert.equal(result.ok, false);
  assert.match(result.errors.join('\n'), /eventIds/);
});

test('rejects an event id that is not in the same reign', () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'book-map-'));
  writeCatalog(root, ['alpha']);
  const reignPath = path.join(root, 'data/books/sample/reigns/alpha.json');
  const reign = JSON.parse(fs.readFileSync(reignPath, 'utf8'));
  reign.people[0].eventIds = ['missing'];
  writeJson(reignPath, reign);
  const result = validateData(root);
  assert.equal(result.ok, false);
  assert.match(result.errors.join('\n'), /missing/);
});

test('accepts a non-core person with an empty eventIds array', () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'book-map-'));
  writeCatalog(root, ['alpha']);
  const reignPath = path.join(root, 'data/books/sample/reigns/alpha.json');
  const reign = JSON.parse(fs.readFileSync(reignPath, 'utf8'));
  reign.people.push({
    id: 'person-2',
    name: '旁人',
    core: false,
    summary: '补充人物。',
    eventIds: [],
  });
  writeJson(reignPath, reign);
  const result = validateData(root);
  assert.equal(result.ok, true, result.errors.join('\n'));
});

test('rejects the Ming book when reign order differs from the spec', () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'book-map-'));
  const bookFile = 'data/books/ming-those-things/book.json';
  writeJson(path.join(root, 'data/books.json'), {
    books: [{ id: 'ming-those-things', title: '明朝那些事儿', bookFile }],
  });
  writeJson(path.join(root, bookFile), {
    id: 'ming-those-things',
    title: '明朝那些事儿',
    reigns: ['chongzhen'],
  });
  writeJson(
    path.join(root, 'data/books/ming-those-things/reigns/chongzhen.json'),
    minimalReign('chongzhen'),
  );
  const result = validateData(root);
  assert.equal(result.ok, false);
  assert.deepEqual(MING_REIGN_ORDER[0], 'hongwu');
  assert.equal(MING_REIGN_ORDER.length, 17);
});

test('rejects a placement that points at a missing event', () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'book-map-'));
  writeCatalog(root, ['alpha'], 'sample-book');
  writeJson(path.join(root, 'data/lines.json'), {
    lines: [{ id: 'europe', title: '欧洲', file: 'data/lines/europe/line.json' }],
  });
  writeJson(path.join(root, 'data/lines/europe/line.json'), {
    id: 'europe',
    title: '欧洲',
    span: '1805–1815',
    intro: '这一段从俄国看起。',
    events: ['napoleonic-wars'],
  });
  writeJson(path.join(root, 'data/lines/europe/events/napoleonic-wars.json'), {
    id: 'napoleonic-wars',
    title: '拿破仑战争',
    years: '1803–1815',
    summary: '法国与欧洲各国长期交战。',
  });
  writeJson(path.join(root, 'data/placements.json'), {
    placements: [{
      bookId: 'sample-book',
      lineId: 'europe',
      years: '1805',
      written: '1869',
      summary: '写这场战争。',
      eventIds: ['missing-event'],
    }],
  });
  const result = validateData(root);
  assert.equal(result.ok, false);
  assert.match(result.errors.join('\n'), /missing-event/);
});

test('accepts a card book placed on an existing event', () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'book-map-'));
  const bookFile = 'data/books/anna/book.json';
  writeJson(path.join(root, 'data/books.json'), {
    books: [{ id: 'anna-karenina', title: '安娜·卡列尼娜', bookFile }],
  });
  writeJson(path.join(root, bookFile), {
    id: 'anna-karenina',
    title: '安娜·卡列尼娜',
    author: '列夫·托尔斯泰',
    template: 'card',
  });
  writeJson(path.join(root, 'data/lines.json'), {
    lines: [{ id: 'europe', title: '欧洲', file: 'data/lines/europe/line.json' }],
  });
  writeJson(path.join(root, 'data/lines/europe/line.json'), {
    id: 'europe',
    title: '欧洲',
    span: '1861',
    intro: '改革之后。',
    events: ['emancipation'],
  });
  writeJson(path.join(root, 'data/lines/europe/events/emancipation.json'), {
    id: 'emancipation',
    title: '农奴制改革',
    years: '1861',
    summary: '农民获得人身自由。',
  });
  writeJson(path.join(root, 'data/placements.json'), {
    placements: [{
      bookId: 'anna-karenina',
      lineId: 'europe',
      years: '1870年代',
      written: '1875–1877',
      summary: '改革之后的庄园和彼得堡。',
      eventIds: ['emancipation'],
    }],
  });
  const result = validateData(root);
  assert.equal(result.ok, true, result.errors.join('\n'));
});

test('the repository data directory is valid', () => {
  const root = path.join(import.meta.dirname, '..');
  const result = validateData(root);
  assert.equal(result.ok, true, result.errors.join('\n'));
});
