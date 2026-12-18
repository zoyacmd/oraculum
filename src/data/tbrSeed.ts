import type { BookCoverMotif, BookSpinePalette, ReadingBook } from '../types/models';

export interface TbrBookSeedEntry {
  id: string;
  title: string;
  author: string;
  genre: string;
  seriesName?: string;
  seriesOrder?: number;
  spinePalette: BookSpinePalette;
  coverColor: string;
  coverMotif: BookCoverMotif;
}

/**
 * Complete user-specified initial To Be Read collection (45 exact original titles tbr_01..tbr_45
 * + curated genre expansion tbr_46..tbr_73 so every genre shelf holds at least 5 volumes).
 * All seeded books begin in 'want' (Want to Read), with totalPages = 0
 * so the reader can enter their specific edition's page count without invented numbers,
 * and isPrimaryCurrentRead = false so nothing is randomly selected.
 */
export const INITIAL_TBR_BOOKS: readonly TbrBookSeedEntry[] = [
  { id: 'tbr_01', title: 'Ninth House', author: 'Leigh Bardugo', genre: 'Dark Academia', seriesName: 'Alex Stern', seriesOrder: 1, spinePalette: 'navy', coverColor: '#131D3B', coverMotif: 'stars' },
  { id: 'tbr_02', title: 'Hell Bent', author: 'Leigh Bardugo', genre: 'Dark Academia', seriesName: 'Alex Stern', seriesOrder: 2, spinePalette: 'burgundy', coverColor: '#3C1D2E', coverMotif: 'key' },
  { id: 'tbr_03', title: 'Lockwood & Co.', author: 'Jonathan Stroud', genre: 'Supernatural Mystery', seriesName: 'Lockwood & Co.', seriesOrder: 1, spinePalette: 'indigo', coverColor: '#1B2B4B', coverMotif: 'lantern' },
  { id: 'tbr_04', title: 'Alone with You in the Ether', author: 'Olivie Blake', genre: 'Romance & Contemporary Fiction', spinePalette: 'violet', coverColor: '#2E2552', coverMotif: 'moon' },
  { id: 'tbr_05', title: 'The Bell Jar', author: 'Sylvia Plath', genre: 'Classics & Literary Fiction', spinePalette: 'slate', coverColor: '#22314A', coverMotif: 'botanical' },
  { id: 'tbr_06', title: 'Crime and Punishment', author: 'Fyodor Dostoevsky', genre: 'Classics & Literary Fiction', spinePalette: 'burgundy', coverColor: '#3A1F2C', coverMotif: 'lantern' },
  { id: 'tbr_07', title: 'White Nights', author: 'Fyodor Dostoevsky', genre: 'Classics & Literary Fiction', spinePalette: 'indigo', coverColor: '#223458', coverMotif: 'moon' },
  { id: 'tbr_08', title: 'The Prince', author: 'Niccolò Machiavelli', genre: 'Philosophy & Reference', spinePalette: 'navy', coverColor: '#162344', coverMotif: 'crown' },
  { id: 'tbr_09', title: 'The Road Not Taken', author: 'Robert Frost', genre: 'Classics & Literary Fiction', spinePalette: 'slate', coverColor: '#1D3347', coverMotif: 'botanical' },
  { id: 'tbr_10', title: 'Ulysses — James Joyce', author: 'James Joyce', genre: 'Classics & Literary Fiction', spinePalette: 'navy', coverColor: '#14203D', coverMotif: 'compass' },
  { id: 'tbr_11', title: 'The Invisible Life of Addie LaRue', author: 'V. E. Schwab', genre: 'Historical Fantasy', spinePalette: 'indigo', coverColor: '#182447', coverMotif: 'stars' },
  { id: 'tbr_12', title: 'The Secret History', author: 'Donna Tartt', genre: 'Dark Academia', spinePalette: 'plum', coverColor: '#30203E', coverMotif: 'quill' },
  { id: 'tbr_13', title: 'Once Upon a Broken Heart', author: 'Stephanie Garber', genre: 'Romance & Contemporary Fiction', seriesName: 'Once Upon a Broken Heart', seriesOrder: 1, spinePalette: 'violet', coverColor: '#3B2752', coverMotif: 'crown' },
  { id: 'tbr_14', title: 'Sands of Arawiya', author: 'Hafsah Faizal', genre: 'Fantasy', seriesName: 'Sands of Arawiya', seriesOrder: 1, spinePalette: 'navy', coverColor: '#19274A', coverMotif: 'moon' },
  { id: 'tbr_15', title: 'Circe', author: 'Madeline Miller', genre: 'Mythological Fiction', spinePalette: 'violet', coverColor: '#2A2352', coverMotif: 'botanical' },
  { id: 'tbr_16', title: 'The Night Circus', author: 'Erin Morgenstern', genre: 'Magical Realism', spinePalette: 'navy', coverColor: '#12192E', coverMotif: 'stars' },
  { id: 'tbr_17', title: 'If We Were Villains', author: 'M. L. Rio', genre: 'Dark Academia', spinePalette: 'burgundy', coverColor: '#3F202F', coverMotif: 'quill' },
  { id: 'tbr_18', title: 'The Fault in Our Stars', author: 'John Green', genre: 'Romance & Contemporary Fiction', spinePalette: 'slate', coverColor: '#1F3556', coverMotif: 'stars' },
  { id: 'tbr_19', title: 'Magnus Chase series', author: 'Rick Riordan', genre: 'Mythological Fantasy', seriesName: 'Magnus Chase & the Gods of Asgard', seriesOrder: 1, spinePalette: 'indigo', coverColor: '#172C4B', coverMotif: 'compass' },
  { id: 'tbr_20', title: 'Hotel Valhalla', author: 'Rick Riordan', genre: 'Mythological Fantasy', seriesName: 'Magnus Chase & the Gods of Asgard', seriesOrder: 2, spinePalette: 'navy', coverColor: '#1A2B4C', coverMotif: 'key' },
  { id: 'tbr_21', title: 'Threads That Bind', author: 'Kika Hatzopoulou', genre: 'Mythic Fantasy', spinePalette: 'plum', coverColor: '#33224A', coverMotif: 'moon' },
  { id: 'tbr_22', title: 'Trials of Apollo series', author: 'Rick Riordan', genre: 'Mythological Fantasy', seriesName: 'Trials of Apollo', seriesOrder: 1, spinePalette: 'indigo', coverColor: '#213058', coverMotif: 'stars' },
  { id: 'tbr_23', title: 'The Sun and the Star', author: 'Rick Riordan & Mark Oshiro', genre: 'Mythological Fantasy', seriesName: 'Trials of Apollo', seriesOrder: 2, spinePalette: 'violet', coverColor: '#26214D', coverMotif: 'lantern' },
  { id: 'tbr_24', title: 'The Kane Chronicles', author: 'Rick Riordan', genre: 'Mythological Fantasy', seriesName: 'The Kane Chronicles', seriesOrder: 1, spinePalette: 'navy', coverColor: '#1B2848', coverMotif: 'key' },
  { id: 'tbr_25', title: 'These Violent Delights', author: 'Chloe Gong', genre: 'Historical Fantasy', seriesName: 'Secret Shanghai', seriesOrder: 1, spinePalette: 'burgundy', coverColor: '#421F30', coverMotif: 'botanical' },
  { id: 'tbr_26', title: 'Our Violent Ends', author: 'Chloe Gong', genre: 'Historical Fantasy', seriesName: 'Secret Shanghai', seriesOrder: 2, spinePalette: 'plum', coverColor: '#381D38', coverMotif: 'botanical' },
  { id: 'tbr_27', title: "Homer's Iliad and Odyssey", author: 'Homer', genre: 'Classical Epic', spinePalette: 'slate', coverColor: '#1F314D', coverMotif: 'compass' },
  { id: 'tbr_28', title: "Sherlock Holmes Collector's Edition", author: 'Arthur Conan Doyle', genre: 'Classic Mystery', seriesName: 'Sherlock Holmes', seriesOrder: 1, spinePalette: 'navy', coverColor: '#15223D', coverMotif: 'key' },
  { id: 'tbr_29', title: "Agatha Christie Collector's Edition", author: 'Agatha Christie', genre: 'Classic Mystery', seriesName: 'Agatha Christie Classics', seriesOrder: 1, spinePalette: 'burgundy', coverColor: '#3A1F31', coverMotif: 'lantern' },
  { id: 'tbr_30', title: 'The Great Gatsby', author: 'F. Scott Fitzgerald', genre: 'Classics & Literary Fiction', spinePalette: 'indigo', coverColor: '#192952', coverMotif: 'lantern' },
  { id: 'tbr_31', title: 'To Kill a Mockingbird', author: 'Harper Lee', genre: 'Classics & Literary Fiction', spinePalette: 'slate', coverColor: '#23354C', coverMotif: 'botanical' },
  { id: 'tbr_32', title: 'Kingdom of Fantasy: The Phoenix of Destiny', author: 'Geronimo Stilton', genre: 'Fantasy Adventure', seriesName: 'Kingdom of Fantasy', seriesOrder: 1, spinePalette: 'violet', coverColor: '#312659', coverMotif: 'crown' },
  { id: 'tbr_33', title: 'The Hobbit', author: 'J. R. R. Tolkien', genre: 'High Fantasy', seriesName: 'Middle-earth', seriesOrder: 1, spinePalette: 'indigo', coverColor: '#1A3049', coverMotif: 'compass' },
  { id: 'tbr_34', title: 'Pride and Prejudice', author: 'Jane Austen', genre: 'Classics & Literary Fiction', spinePalette: 'plum', coverColor: '#362442', coverMotif: 'quill' },
  { id: 'tbr_35', title: 'Ariadne', author: 'Jennifer Saint', genre: 'Mythological Fiction', spinePalette: 'violet', coverColor: '#2C2656', coverMotif: 'moon' },
  { id: 'tbr_36', title: 'Jane Eyre', author: 'Charlotte Brontë', genre: 'Classics & Literary Fiction', spinePalette: 'burgundy', coverColor: '#3B2233', coverMotif: 'lantern' },
  { id: 'tbr_37', title: 'Legendborn', author: 'Tracy Deonn', genre: 'Urban Fantasy', seriesName: 'The Legendborn Cycle', seriesOrder: 1, spinePalette: 'navy', coverColor: '#18244A', coverMotif: 'crown' },
  { id: 'tbr_38', title: 'The Atlas Six', author: 'Olivie Blake', genre: 'Dark Academia', seriesName: 'The Atlas', seriesOrder: 1, spinePalette: 'slate', coverColor: '#1B2842', coverMotif: 'stars' },
  { id: 'tbr_39', title: 'The Murder of Roger Ackroyd', author: 'Agatha Christie', genre: 'Classic Mystery', seriesName: 'Agatha Christie Classics', seriesOrder: 2, spinePalette: 'plum', coverColor: '#36213B', coverMotif: 'key' },
  { id: 'tbr_40', title: "Cain's Jawbone", author: 'Edward Powys Mathers', genre: 'Puzzle Mystery', spinePalette: 'navy', coverColor: '#161F38', coverMotif: 'quill' },
  { id: 'tbr_41', title: 'The Mythology Book', author: 'DK Publishing', genre: 'Philosophy & Reference', spinePalette: 'indigo', coverColor: '#1E2C54', coverMotif: 'stars' },
  { id: 'tbr_42', title: 'Les Misérables', author: 'Victor Hugo', genre: 'Classics & Literary Fiction', spinePalette: 'burgundy', coverColor: '#3D1E2D', coverMotif: 'crown' },
  { id: 'tbr_43', title: 'A Darker Shade of Magic', author: 'V. E. Schwab', genre: 'Fantasy', seriesName: 'Shades of Magic', seriesOrder: 1, spinePalette: 'burgundy', coverColor: '#401F30', coverMotif: 'compass' },
  { id: 'tbr_44', title: 'His Dark Materials series — Philip Pullman', author: 'Philip Pullman', genre: 'Fantasy', seriesName: 'His Dark Materials', seriesOrder: 1, spinePalette: 'navy', coverColor: '#162547', coverMotif: 'compass' },
  { id: 'tbr_45', title: 'The Book Thief', author: 'Markus Zusak', genre: 'Classics & Literary Fiction', spinePalette: 'slate', coverColor: '#1D293E', coverMotif: 'quill' },
  // Fantasy & Mythology additions
  { id: 'tbr_46', title: 'Percy Jackson and the Olympians', author: 'Rick Riordan', genre: 'Mythological Fantasy', seriesName: 'Camp Half-Blood Chronicles', seriesOrder: 1, spinePalette: 'indigo', coverColor: '#17294E', coverMotif: 'compass' },
  { id: 'tbr_47', title: 'The Heroes of Olympus', author: 'Rick Riordan', genre: 'Mythological Fantasy', seriesName: 'Camp Half-Blood Chronicles', seriesOrder: 2, spinePalette: 'navy', coverColor: '#1A2D54', coverMotif: 'stars' },
  { id: 'tbr_48', title: 'The Song of Achilles', author: 'Madeline Miller', genre: 'Mythological Fiction', spinePalette: 'violet', coverColor: '#2E2556', coverMotif: 'crown' },
  { id: 'tbr_49', title: 'The Priory of the Orange Tree', author: 'Samantha Shannon', genre: 'High Fantasy', seriesName: 'The Roots of Chaos', seriesOrder: 1, spinePalette: 'forest', coverColor: '#1A342C', coverMotif: 'crown' },
  { id: 'tbr_50', title: 'The Poppy War', author: 'R. F. Kuang', genre: 'Fantasy', seriesName: 'The Poppy War', seriesOrder: 1, spinePalette: 'burgundy', coverColor: '#441E2B', coverMotif: 'lantern' },
  { id: 'tbr_51', title: 'The Once and Future King', author: 'T. H. White', genre: 'Arthurian Fantasy', spinePalette: 'slate', coverColor: '#1E2F49', coverMotif: 'crown' },
  { id: 'tbr_52', title: 'The Stardust Thief', author: 'Chelsea Abdullah', genre: 'Fantasy', seriesName: 'The Sandsea Trilogy', seriesOrder: 1, spinePalette: 'plum', coverColor: '#2F2046', coverMotif: 'moon' },
  // Dark Academia additions
  { id: 'tbr_53', title: 'Babel', author: 'R. F. Kuang', genre: 'Dark Academia', spinePalette: 'navy', coverColor: '#141E38', coverMotif: 'quill' },
  { id: 'tbr_54', title: 'The Maidens', author: 'Alex Michaelides', genre: 'Dark Academia', spinePalette: 'plum', coverColor: '#2D1E3A', coverMotif: 'botanical' },
  // Classics & Literary Fiction additions
  { id: 'tbr_55', title: 'The Metamorphosis — Franz Kafka', author: 'Franz Kafka', genre: 'Classics & Literary Fiction', spinePalette: 'slate', coverColor: '#1E2A3F', coverMotif: 'key' },
  { id: 'tbr_56', title: 'The Trial — Franz Kafka', author: 'Franz Kafka', genre: 'Classics & Literary Fiction', spinePalette: 'navy', coverColor: '#152038', coverMotif: 'lantern' },
  { id: 'tbr_57', title: 'The Stranger — Albert Camus', author: 'Albert Camus', genre: 'Classics & Literary Fiction', spinePalette: 'indigo', coverColor: '#1D2F52', coverMotif: 'compass' },
  { id: 'tbr_58', title: 'The Picture of Dorian Gray — Oscar Wilde', author: 'Oscar Wilde', genre: 'Classics & Literary Fiction', spinePalette: 'forest', coverColor: '#1B3028', coverMotif: 'botanical' },
  { id: 'tbr_59', title: 'Wuthering Heights — Emily Brontë', author: 'Emily Brontë', genre: 'Classics & Literary Fiction', spinePalette: 'burgundy', coverColor: '#391E2D', coverMotif: 'moon' },
  { id: 'tbr_60', title: 'Little Women — Louisa May Alcott', author: 'Louisa May Alcott', genre: 'Classics & Literary Fiction', spinePalette: 'plum', coverColor: '#37233F', coverMotif: 'quill' },
  { id: 'tbr_61', title: 'The Brothers Karamazov — Fyodor Dostoevsky', author: 'Fyodor Dostoevsky', genre: 'Classics & Literary Fiction', spinePalette: 'navy', coverColor: '#17223D', coverMotif: 'lantern' },
  { id: 'tbr_62', title: 'Anna Karenina — Leo Tolstoy', author: 'Leo Tolstoy', genre: 'Classics & Literary Fiction', spinePalette: 'burgundy', coverColor: '#3F2131', coverMotif: 'crown' },
  // Mystery additions
  { id: 'tbr_63', title: 'And Then There Were None — Agatha Christie', author: 'Agatha Christie', genre: 'Classic Mystery', seriesName: 'Agatha Christie Classics', seriesOrder: 3, spinePalette: 'navy', coverColor: '#15213B', coverMotif: 'key' },
  { id: 'tbr_64', title: 'Murder on the Orient Express — Agatha Christie', author: 'Agatha Christie', genre: 'Classic Mystery', seriesName: 'Agatha Christie Classics', seriesOrder: 4, spinePalette: 'burgundy', coverColor: '#3E1E2E', coverMotif: 'compass' },
  { id: 'tbr_65', title: 'The ABC Murders — Agatha Christie', author: 'Agatha Christie', genre: 'Classic Mystery', seriesName: 'Agatha Christie Classics', seriesOrder: 5, spinePalette: 'indigo', coverColor: '#1E2D52', coverMotif: 'lantern' },
  { id: 'tbr_66', title: 'The Hound of the Baskervilles — Arthur Conan Doyle', author: 'Arthur Conan Doyle', genre: 'Classic Mystery', seriesName: 'Sherlock Holmes', seriesOrder: 2, spinePalette: 'forest', coverColor: '#1A2D26', coverMotif: 'moon' },
  { id: 'tbr_67', title: 'The Sign of Four — Arthur Conan Doyle', author: 'Arthur Conan Doyle', genre: 'Classic Mystery', seriesName: 'Sherlock Holmes', seriesOrder: 3, spinePalette: 'slate', coverColor: '#1F2F48', coverMotif: 'key' },
  // Romance & Contemporary Fiction additions
  { id: 'tbr_68', title: 'Normal People — Sally Rooney', author: 'Sally Rooney', genre: 'Romance & Contemporary Fiction', spinePalette: 'slate', coverColor: '#22354E', coverMotif: 'moon' },
  { id: 'tbr_69', title: 'The Seven Husbands of Evelyn Hugo — Taylor Jenkins Reid', author: 'Taylor Jenkins Reid', genre: 'Romance & Contemporary Fiction', spinePalette: 'forest', coverColor: '#1B332A', coverMotif: 'stars' },
  { id: 'tbr_70', title: 'Before the Coffee Gets Cold — Toshikazu Kawaguchi', author: 'Toshikazu Kawaguchi', genre: 'Romance & Contemporary Fiction', spinePalette: 'plum', coverColor: '#332242', coverMotif: 'lantern' },
  // Philosophy & Mythology Reference additions (completing 5+ books on Philosophy & Reference shelf)
  { id: 'tbr_71', title: 'Meditations — Marcus Aurelius', author: 'Marcus Aurelius', genre: 'Philosophy & Reference', spinePalette: 'slate', coverColor: '#1E2D45', coverMotif: 'crown' },
  { id: 'tbr_72', title: 'Letters from a Stoic — Seneca', author: 'Seneca', genre: 'Philosophy & Reference', spinePalette: 'indigo', coverColor: '#1A284C', coverMotif: 'quill' },
  { id: 'tbr_73', title: 'Norse Mythology — Neil Gaiman', author: 'Neil Gaiman', genre: 'Philosophy & Reference', spinePalette: 'navy', coverColor: '#14213F', coverMotif: 'stars' },
];

export interface BookProgressInfo {
  completed: number;
  remaining: number | null;
  percent: number | null;
  hasPageCount: boolean;
}

export function computeBookProgress(currentPage: number, totalPages: number): BookProgressInfo {
  const safeCurrent = Math.max(0, Math.round(currentPage || 0));
  const safeTotal = Math.max(0, Math.round(totalPages || 0));
  if (safeTotal <= 0) {
    return {
      completed: safeCurrent,
      remaining: null,
      percent: null,
      hasPageCount: false,
    };
  }
  const completed = Math.min(safeCurrent, safeTotal);
  const remaining = Math.max(0, safeTotal - completed);
  const percent = Math.min(100, Math.round((completed / safeTotal) * 100));
  return {
    completed,
    remaining,
    percent,
    hasPageCount: true,
  };
}

export type GenreShelfCategory =
  | 'Fantasy & Mythology'
  | 'Dark Academia'
  | 'Classics & Literary Fiction'
  | 'Mystery & Detective Fiction'
  | 'Romance & Contemporary Fiction'
  | 'Philosophy & Reference'
  | 'Science Fiction'
  | 'Poetry'
  | 'Non-fiction';

export const GENRE_SHELF_ORDER: readonly GenreShelfCategory[] = [
  'Fantasy & Mythology',
  'Dark Academia',
  'Classics & Literary Fiction',
  'Mystery & Detective Fiction',
  'Romance & Contemporary Fiction',
  'Philosophy & Reference',
  'Science Fiction',
  'Poetry',
  'Non-fiction',
] as const;

export function classifyBookGenreShelf(
  book: Pick<ReadingBook, 'genre' | 'title'>
): GenreShelfCategory {
  const t = book.title.toLowerCase();
  const g = book.genre.toLowerCase();

  if (
    t === 'ninth house' ||
    t === 'hell bent' ||
    t === 'the secret history' ||
    t === 'if we were villains' ||
    t === 'the atlas six' ||
    t === 'babel' ||
    t === 'the maidens'
  ) {
    return 'Dark Academia';
  }
  if (
    t.includes('lockwood') ||
    t.includes('sherlock') ||
    t.includes('agatha') ||
    t.includes('roger ackroyd') ||
    t.includes("cain's jawbone") ||
    t.includes('there were none') ||
    t.includes('orient express') ||
    t.includes('abc murders') ||
    t.includes('baskervilles') ||
    t.includes('sign of four')
  ) {
    return 'Mystery & Detective Fiction';
  }
  if (
    t === 'alone with you in the ether' ||
    t === 'once upon a broken heart' ||
    t === 'the fault in our stars' ||
    t.startsWith('normal people') ||
    t.startsWith('the seven husbands of evelyn hugo') ||
    t.startsWith('before the coffee gets cold')
  ) {
    return 'Romance & Contemporary Fiction';
  }
  if (
    t === 'the prince' ||
    t === 'the mythology book' ||
    t.startsWith('meditations') ||
    t.startsWith('letters from a stoic') ||
    t.startsWith('norse mythology')
  ) {
    return 'Philosophy & Reference';
  }
  if (
    t === 'the great gatsby' ||
    t === 'to kill a mockingbird' ||
    t === 'pride and prejudice' ||
    t === 'jane eyre' ||
    t === 'les misérables' ||
    t === 'the bell jar' ||
    t === 'crime and punishment' ||
    t === 'white nights' ||
    t === 'the road not taken' ||
    t === 'the book thief' ||
    t.startsWith('ulysses') ||
    t.startsWith('the metamorphosis') ||
    t.startsWith('the trial') ||
    t.startsWith('the stranger') ||
    t.startsWith('the picture of dorian gray') ||
    t.startsWith('wuthering heights') ||
    t.startsWith('little women') ||
    t.startsWith('the brothers karamazov') ||
    t.startsWith('anna karenina')
  ) {
    return 'Classics & Literary Fiction';
  }

  if (g.includes('sci') || g.includes('science fiction')) return 'Science Fiction';
  if (g.includes('mystery') || g.includes('thriller') || g.includes('detective')) {
    return 'Mystery & Detective Fiction';
  }
  if (g.includes('dark academia')) return 'Dark Academia';
  if (g.includes('poetry')) return 'Poetry';
  if (g.includes('philosophy') || g.includes('reference')) return 'Philosophy & Reference';
  if (g.includes('non-fiction') || g.includes('nonfiction') || g.includes('memoir')) {
    return 'Non-fiction';
  }
  if (g.includes('romance') || g.includes('contemporary')) {
    return 'Romance & Contemporary Fiction';
  }
  if (
    (g.includes('classic') || g.includes('literary') || g.includes('modernist') || g.includes('historical fiction')) &&
    !g.includes('epic') &&
    !g.includes('fantasy')
  ) {
    return 'Classics & Literary Fiction';
  }
  return 'Fantasy & Mythology';
}

export function buildSeedReadingBook(entry: TbrBookSeedEntry, ts: string): ReadingBook {
  return {
    id: entry.id,
    title: entry.title,
    author: entry.author,
    shelf: 'want',
    genre: entry.genre,
    coverColor: entry.coverColor,
    totalPages: 0,
    currentPage: 0,
    review: '',
    notes: '',
    quotes: [],
    seriesName: entry.seriesName,
    seriesOrder: entry.seriesOrder,
    isPrimaryCurrentRead: false,
    customShelves: [],
    spinePalette: entry.spinePalette,
    coverMotif: entry.coverMotif,
    createdAt: ts,
    updatedAt: ts,
  };
}
