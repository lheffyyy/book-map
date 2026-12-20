import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';

const data = JSON.parse(fs.readFileSync(new URL('../data/chronoatlas.json', import.meta.url), 'utf8'));

function book(id) {
  return data.books.find((item) => item.id === id);
}

function era(id) {
  return data.eras.find((item) => item.id === id);
}

test('every book sits inside its era and only cites that era’s events', () => {
  const eras = new Map(data.eras.map((item) => [item.id, item]));
  for (const item of data.books) {
    const period = eras.get(item.primaryEraId);
    assert.ok(period, item.id);
    assert.ok(item.yearRange[0] <= item.yearRange[1], item.id);
    assert.ok(item.yearRange[0] >= period.startYear, `${item.id} starts before ${period.id}`);
    assert.ok(item.yearRange[1] <= period.endYear, `${item.id} ends after ${period.id}`);
    const eventIds = new Set(period.events.map((event) => event.id));
    for (const eventId of item.eventIds) {
      assert.ok(eventIds.has(eventId), `${item.id} cites missing event ${eventId}`);
    }
  }
});

test('《明朝那些事儿》uses the bundled cover image', () => {
  assert.equal(book('ming-chaoshi').coverImage, 'images/covers/ming-those-things.jpg');
  assert.ok(fs.existsSync(new URL(`../${book('ming-chaoshi').coverImage}`, import.meta.url)));
});

test('sample dates from the design file are corrected', () => {
  assert.deepEqual(book('great-gatsby').yearRange, [1922, 1922]);
  assert.match(book('great-gatsby').pubYear, /1925/);
  assert.equal(era('us-roaring').startYear, 1920);
  assert.equal(era('us-roaring').endYear, 1929);

  assert.deepEqual(book('count-of-monte-cristo').yearRange, [1815, 1838]);
  const july = era('fr-restoration').events.find((event) => event.id === 'fr-july');
  assert.equal(july.title.includes('1832'), false);
  assert.equal(july.title.includes('街垒'), false);
  assert.equal(book('count-of-monte-cristo').eventIds.includes('fr-1832'), false);

  assert.deepEqual(book('tale-of-two-cities').yearRange, [1775, 1794]);
  assert.equal(era('fr-revolution').startYear, 1775);

  assert.match(book('the-prince').pubYear, /1532/);
  assert.ok(book('the-prince').deeds.some((deed) => deed.year.includes('1513')));
  assert.equal(era('it-renaissance').endYear, 1559);
  assert.ok(era('it-renaissance').endYear < 1870);

  assert.equal(book('shuihu-song').eventIds.includes('song-jingkang'), false);
  assert.deepEqual(book('shuihu-song').yearRange, [1119, 1121]);

  assert.match(book('honglou-qing').pubYear, /1791/);
  assert.ok(book('honglou-qing').yearRange[0] >= 1735);
  assert.ok(book('honglou-qing').yearRange[1] <= 1795);
  assert.equal(era('cn-qing').startYear, 1644);
  assert.equal(era('cn-qing').endYear, 1912);

  assert.deepEqual(book('war-and-peace').yearRange, [1805, 1820]);
  assert.equal(era('ru-napoleon').endYear, 1820);

  const jiajing = era('cn-ming').events.find((event) => event.id === 'ming-jiajing');
  assert.equal(jiajing.year, '1522–1566');
  assert.equal(jiajing.title.includes('改稻为桑'), false);
  assert.deepEqual(book('daming-1566').yearRange, [1566, 1566]);

  assert.match(book('wanli-1587').pubYear, /1981/);
  assert.deepEqual(book('wanli-1587').yearRange, [1587, 1587]);
  assert.deepEqual(book('berlin-alexanderplatz').yearRange, [1927, 1929]);
  assert.match(book('berlin-alexanderplatz').pubYear, /1929/);
  assert.match(book('hard-times').pubYear, /1854/);
});
