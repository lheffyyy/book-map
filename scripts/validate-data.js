import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const MING_REIGN_ORDER = [
  'hongwu',
  'jianwen',
  'yongle',
  'hongxi',
  'xuande',
  'zhengtong',
  'jingtai',
  'tianshun',
  'chenghua',
  'hongzhi',
  'zhengde',
  'jiajing',
  'longqing',
  'wanli',
  'taichang',
  'tianqi',
  'chongzhen',
];

function isNonEmptyString(value) {
  return typeof value === 'string' && value.trim() !== '';
}

function readJson(file, errors, label) {
  if (!fs.existsSync(file)) {
    errors.push(`${label} 不存在：${file}`);
    return null;
  }
  try {
    return JSON.parse(fs.readFileSync(file, 'utf8'));
  } catch (error) {
    errors.push(`${label} 无法解析：${file}（${error.message}）`);
    return null;
  }
}

function validateReign(reign, file, errors, rootDir) {
  const id = path.basename(file, '.json');
  if (!reign) return;
  if (reign.id !== id) errors.push(`${file} 的 id 与文件名不一致`);
  for (const field of ['eraName', 'emperor', 'years', 'lifespan', 'biography', 'portrait']) {
    if (!isNonEmptyString(reign[field])) errors.push(`${id} 缺少 ${field}`);
  }
  if (isNonEmptyString(reign.portrait) && !fs.existsSync(path.join(rootDir, reign.portrait))) {
    errors.push(`${id} 的头像不存在：${reign.portrait}`);
  }
  validateEventsAndPeople(reign, id, errors);
}

function validateSegment(segment, file, errors) {
  const id = path.basename(file, '.json');
  if (!segment) return;
  if (segment.id !== id) errors.push(`${file} 的 id 与文件名不一致`);
  for (const field of ['title', 'summary']) {
    if (!isNonEmptyString(segment[field])) errors.push(`${id} 缺少 ${field}`);
  }
  validateEventsAndPeople(segment, id, errors);
}

function validateEventsAndPeople(record, id, errors) {
  if (!Array.isArray(record.events) || record.events.length === 0) {
    errors.push(`${id} 至少要有一条大事`);
  }
  const eventIds = new Set();
  for (const event of record.events || []) {
    if (!isNonEmptyString(event.id) || !isNonEmptyString(event.title) || !isNonEmptyString(event.summary)) {
      errors.push(`${id} 的大事缺少 id、title 或 summary`);
      continue;
    }
    if (eventIds.has(event.id)) errors.push(`${id} 的大事 id 重复：${event.id}`);
    eventIds.add(event.id);
  }
  if (!Array.isArray(record.people) || !record.people.some((person) => person.core === true)) {
    errors.push(`${id} 至少要有一位核心人物`);
  }
  const personIds = new Set();
  for (const person of record.people || []) {
    if (!isNonEmptyString(person.id) || !isNonEmptyString(person.name) || !isNonEmptyString(person.summary)) {
      errors.push(`${id} 的人物缺少 id、name 或 summary`);
    }
    if (person.id && personIds.has(person.id)) errors.push(`${id} 的人物 id 重复：${person.id}`);
    if (person.id) personIds.add(person.id);
    if (!Array.isArray(person.eventIds)) {
      errors.push(`${id} 的 ${person.name || person.id} 缺少 eventIds 数组`);
      continue;
    }
    if (person.core === true && person.eventIds.length === 0) {
      errors.push(`${id} 的核心人物 ${person.name} eventIds 不能为空`);
    }
    for (const eventId of person.eventIds) {
      if (!eventIds.has(eventId)) errors.push(`${id} 的 ${person.name} 指向不存在的事件 ${eventId}`);
    }
  }
  const knownPeople = new Set((record.people || []).map((person) => person.id).filter(Boolean));
  for (const person of record.people || []) {
    for (const link of person.relatesTo || []) {
      if (!knownPeople.has(link.id)) errors.push(`${id} 的 ${person.name} 指向不存在的人物 ${link.id}`);
      if (link.kind !== 'ally' && link.kind !== 'rival') {
        errors.push(`${id} 的 ${person.name} 与 ${link.id} 的关系必须是 ally 或 rival`);
      }
    }
  }
}

function validateAtlas(rootDir, errors, books) {
  const linesPath = path.join(rootDir, 'data/lines.json');
  if (!fs.existsSync(linesPath)) return;
  const catalog = readJson(linesPath, errors, 'lines.json');
  if (!catalog || !Array.isArray(catalog.lines)) {
    if (catalog) errors.push('lines.json 缺少 lines 数组');
    return;
  }
  const placementsDoc = readJson(path.join(rootDir, 'data/placements.json'), errors, 'placements.json');
  const placements = Array.isArray(placementsDoc?.placements) ? placementsDoc.placements : [];
  if (placementsDoc && !Array.isArray(placementsDoc.placements)) {
    errors.push('placements.json 缺少 placements 数组');
  }
  const eventsByLine = new Map();
  for (const entry of catalog.lines) {
    if (!isNonEmptyString(entry.file)) {
      errors.push(`${entry.id || '未知历史线'} 缺少 file`);
      continue;
    }
    const line = readJson(path.join(rootDir, entry.file), errors, entry.file);
    if (!line) continue;
    if (line.id !== entry.id) errors.push(`${entry.file} 的 id 与 lines.json 不一致`);
    for (const field of ['title', 'span', 'intro']) {
      if (!isNonEmptyString(line[field])) errors.push(`${line.id || entry.file} 缺少 ${field}`);
    }
    const eventIds = [];
    if (isNonEmptyString(line.eventsFromBook)) {
      const book = books.get(line.eventsFromBook);
      if (!book) errors.push(`${line.id} 指向不存在的书 ${line.eventsFromBook}`);
      else eventIds.push(...(book.reigns || []));
    } else if (Array.isArray(line.events)) {
      for (const eventId of line.events) {
        const eventPath = path.join(rootDir, 'data/lines', line.id, 'events', `${eventId}.json`);
        const event = readJson(eventPath, errors, eventId);
        if (!event) continue;
        if (event.id !== eventId) errors.push(`${eventPath} 的 id 与文件名不一致`);
        for (const field of ['title', 'years', 'summary']) {
          if (!isNonEmptyString(event[field])) errors.push(`${eventId} 缺少 ${field}`);
        }
        eventIds.push(eventId);
      }
    } else {
      errors.push(`${line.id} 缺少 events`);
    }
    eventsByLine.set(line.id, new Set(eventIds));
  }
  for (const placement of placements) {
    const label = placement.bookId || '未知书';
    if (!books.has(placement.bookId)) errors.push(`挂载指向不存在的书 ${label}`);
    const known = eventsByLine.get(placement.lineId);
    if (!known) errors.push(`${label} 指向不存在的历史线 ${placement.lineId || ''}`);
    for (const field of ['years', 'written', 'summary']) {
      if (!isNonEmptyString(placement[field])) errors.push(`${label} 的挂载缺少 ${field}`);
    }
    if (!Array.isArray(placement.eventIds) || placement.eventIds.length === 0) {
      errors.push(`${label} 的挂载缺少 eventIds`);
      continue;
    }
    for (const eventId of placement.eventIds) {
      if (known && !known.has(eventId)) errors.push(`${label} 指向不存在的事件 ${eventId}`);
    }
  }
}

export function validateData(rootDir) {
  const errors = [];
  const catalog = readJson(path.join(rootDir, 'data/books.json'), errors, 'books.json');
  if (!catalog || !Array.isArray(catalog.books)) {
    if (catalog) errors.push('books.json 缺少 books 数组');
    return { ok: false, errors };
  }
  const books = new Map();
  for (const entry of catalog.books) {
    if (!isNonEmptyString(entry.bookFile)) {
      errors.push(`${entry.id || '未知书'} 缺少 bookFile`);
      continue;
    }
    const bookPath = path.join(rootDir, entry.bookFile);
    const book = readJson(bookPath, errors, entry.bookFile);
    if (!book) continue;
    books.set(book.id, book);
    if (book.id !== entry.id) errors.push(`${entry.bookFile} 的 id 与 books.json 不一致`);
    if (Array.isArray(book.reigns)) {
      if (book.id === 'ming-those-things') {
        const sameOrder = book.reigns.length === MING_REIGN_ORDER.length
          && book.reigns.every((id, index) => id === MING_REIGN_ORDER[index]);
        if (!sameOrder) errors.push('明朝那些事儿的朝代顺序与规格不一致');
      }
      const bookDir = path.dirname(bookPath);
      for (const reignId of book.reigns) {
        const reignPath = path.join(bookDir, 'reigns', `${reignId}.json`);
        const reign = readJson(reignPath, errors, reignId);
        validateReign(reign, reignPath, errors, rootDir);
      }
    } else if (book.template === 'card') {
      if (!isNonEmptyString(book.author)) errors.push(`${book.id} 缺少 author`);
      if (!isNonEmptyString(book.title)) errors.push(`${book.id} 缺少 title`);
    } else if (Array.isArray(book.segments)) {
      const bookDir = path.dirname(bookPath);
      for (const segmentId of book.segments) {
        const segmentPath = path.join(bookDir, 'segments', `${segmentId}.json`);
        const segment = readJson(segmentPath, errors, segmentId);
        validateSegment(segment, segmentPath, errors);
      }
    } else {
      errors.push(`${book.id} 缺少 reigns`);
    }
  }
  validateAtlas(rootDir, errors, books);
  return { ok: errors.length === 0, errors };
}

const isMain = process.argv[1]
  && fileURLToPath(import.meta.url) === path.resolve(process.argv[1]);

if (isMain) {
  const result = validateData(path.join(import.meta.dirname, '..'));
  if (!result.ok) {
    for (const error of result.errors) console.error(error);
    process.exit(1);
  }
  console.log('ok');
}
