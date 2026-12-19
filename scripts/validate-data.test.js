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

test('the repository data directory is valid', () => {
  const root = path.join(import.meta.dirname, '..');
  const result = validateData(root);
  assert.equal(result.ok, true, result.errors.join('\n'));
});
