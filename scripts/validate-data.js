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
  if (!Array.isArray(reign.events) || reign.events.length === 0) {
    errors.push(`${id} 至少要有一条大事`);
  }
  const eventIds = new Set();
  for (const event of reign.events || []) {
    if (!isNonEmptyString(event.id) || !isNonEmptyString(event.title) || !isNonEmptyString(event.summary)) {
      errors.push(`${id} 的大事缺少 id、title 或 summary`);
      continue;
    }
    if (eventIds.has(event.id)) errors.push(`${id} 的大事 id 重复：${event.id}`);
    eventIds.add(event.id);
  }
  if (!Array.isArray(reign.people) || !reign.people.some((person) => person.core === true)) {
    errors.push(`${id} 至少要有一位核心人物`);
  }
  const personIds = new Set();
  for (const person of reign.people || []) {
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
      if (!eventIds.has(eventId)) {
        errors.push(`${id} 的 ${person.name} 指向不存在的事件 ${eventId}`);
      }
    }
  }
  const knownPeople = new Set((reign.people || []).map((person) => person.id).filter(Boolean));
  for (const person of reign.people || []) {
    for (const link of person.relatesTo || []) {
      if (!knownPeople.has(link.id)) {
        errors.push(`${id} 的 ${person.name} 指向不存在的人物 ${link.id}`);
      }
      if (link.kind !== 'ally' && link.kind !== 'rival') {
        errors.push(`${id} 的 ${person.name} 与 ${link.id} 的关系必须是 ally 或 rival`);
      }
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
  for (const entry of catalog.books) {
    if (!isNonEmptyString(entry.bookFile)) {
      errors.push(`${entry.id || '未知书'} 缺少 bookFile`);
      continue;
    }
    const bookPath = path.join(rootDir, entry.bookFile);
    const book = readJson(bookPath, errors, entry.bookFile);
    if (!book) continue;
    if (book.id !== entry.id) errors.push(`${entry.bookFile} 的 id 与 books.json 不一致`);
    if (!Array.isArray(book.reigns)) {
      errors.push(`${book.id} 缺少 reigns`);
      continue;
    }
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
  }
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
