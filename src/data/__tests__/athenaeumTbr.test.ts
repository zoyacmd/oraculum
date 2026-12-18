import assert from 'node:assert/strict';
import {
  buildSeedReadingBook,
  classifyBookGenreShelf,
  computeBookProgress,
  INITIAL_TBR_BOOKS,
} from '../tbrSeed.ts';

const EXPECTED_CORE_45_TITLES = [
  'Ninth House',
  'Hell Bent',
  'Lockwood & Co.',
  'Alone with You in the Ether',
  'The Bell Jar',
  'Crime and Punishment',
  'White Nights',
  'The Prince',
  'The Road Not Taken',
  'Ulysses — James Joyce',
  'The Invisible Life of Addie LaRue',
  'The Secret History',
  'Once Upon a Broken Heart',
  'Sands of Arawiya',
  'Circe',
  'The Night Circus',
  'If We Were Villains',
  'The Fault in Our Stars',
  'Magnus Chase series',
  'Hotel Valhalla',
  'Threads That Bind',
  'Trials of Apollo series',
  'The Sun and the Star',
  'The Kane Chronicles',
  'These Violent Delights',
  'Our Violent Ends',
  "Homer's Iliad and Odyssey",
  "Sherlock Holmes Collector's Edition",
  "Agatha Christie Collector's Edition",
  'The Great Gatsby',
  'To Kill a Mockingbird',
  'Kingdom of Fantasy: The Phoenix of Destiny',
  'The Hobbit',
  'Pride and Prejudice',
  'Ariadne',
  'Jane Eyre',
  'Legendborn',
  'The Atlas Six',
  'The Murder of Roger Ackroyd',
  "Cain's Jawbone",
  'The Mythology Book',
  'Les Misérables',
  'A Darker Shade of Magic',
  'His Dark Materials series — Philip Pullman',
  'The Book Thief',
];

assert.ok(INITIAL_TBR_BOOKS.length >= 45, 'Must contain all 45 core titles plus genre expansions');
assert.deepEqual(
  INITIAL_TBR_BOOKS.slice(0, 45).map((b) => b.title),
  EXPECTED_CORE_45_TITLES,
  'First 45 titles must remain intact and in exact order'
);

const uniqueIds = new Set(INITIAL_TBR_BOOKS.map((b) => b.id));
assert.equal(uniqueIds.size, INITIAL_TBR_BOOKS.length, 'All seeded book IDs must be unique');

const uniqueTitles = new Set(INITIAL_TBR_BOOKS.map((b) => b.title.trim().toLowerCase()));
assert.equal(uniqueTitles.size, INITIAL_TBR_BOOKS.length, 'Zero duplicate book titles allowed');

const ts = '2026-12-16T00:00:00.000Z';
const genreCounts = new Map<string, number>();
for (const entry of INITIAL_TBR_BOOKS) {
  const book = buildSeedReadingBook(entry, ts);
  assert.equal(book.shelf, 'want', `${book.title} must start in Want to Read`);
  assert.equal(book.isPrimaryCurrentRead, false, `${book.title} must not be auto-selected`);
  assert.equal(book.totalPages, 0, `${book.title} must not invent page counts`);
  assert.equal(book.currentPage, 0);

  const bucket = classifyBookGenreShelf(book);
  genreCounts.set(bucket, (genreCounts.get(bucket) ?? 0) + 1);
}

for (const [genreName, count] of genreCounts.entries()) {
  assert.ok(
    count >= 5,
    `Genre shelf "${genreName}" must hold at least 5 books (found ${count})`
  );
}

// Progress calculation with unknown (0) edition page count vs user-specified page count
const unknownPages = computeBookProgress(24, 0);
assert.equal(unknownPages.hasPageCount, false);
assert.equal(unknownPages.completed, 24);
assert.equal(unknownPages.remaining, null);
assert.equal(unknownPages.percent, null);

const withPages = computeBookProgress(100, 400);
assert.equal(withPages.hasPageCount, true);
assert.equal(withPages.completed, 100);
assert.equal(withPages.remaining, 300);
assert.equal(withPages.percent, 25);

console.log(
  `All Athenaeum (${INITIAL_TBR_BOOKS.length} books across ${genreCounts.size} genres >=5 each) unit tests passed.`
);
