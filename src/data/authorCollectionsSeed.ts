import type { AuthorCollection } from '../types/models';

export const DEFAULT_AUTHOR_COLLECTIONS: AuthorCollection[] = [
  {
    id: 'auth_kafka',
    author: 'Franz Kafka',
    note: 'Absurdist, existential, and hauntingly introspective short fiction and novels.',
    titles: ['The Metamorphosis', 'The Trial', 'The Castle', 'Letters to Milena'],
  },
  {
    id: 'auth_riordan',
    author: 'Rick Riordan',
    note: 'Modern mythological adventures across Greek, Roman, Norse, and Egyptian worlds.',
    titles: [
      'Percy Jackson & the Olympians',
      'Heroes of Olympus',
      'Magnus Chase series',
      'Trials of Apollo series',
      'The Kane Chronicles',
    ],
  },
  {
    id: 'auth_austen',
    author: 'Jane Austen',
    note: 'Sharp-witted Regency classics on society, love, and independence.',
    titles: ['Pride and Prejudice', 'Sense and Sensibility', 'Emma', 'Persuasion'],
  },
  {
    id: 'auth_christie',
    author: 'Agatha Christie',
    note: 'Ingenious golden-age detective puzzles and atmospheric locked-room mysteries.',
    titles: [
      'The Murder of Roger Ackroyd',
      'And Then There Were None',
      'Murder on the Orient Express',
      'Death on the Nile',
    ],
  },
  {
    id: 'auth_doyle',
    author: 'Arthur Conan Doyle',
    note: 'Victorian London deductive mysteries following Sherlock Holmes and Dr. Watson.',
    titles: [
      'A Study in Scarlet',
      'The Hound of the Baskervilles',
      'The Adventures of Sherlock Holmes',
    ],
  },
  {
    id: 'auth_shakespeare',
    author: 'William Shakespeare',
    note: 'Timeless tragedies, comedies, histories, and poetic verse.',
    titles: ['Hamlet', 'Macbeth', 'Twelfth Night', 'A Midsummer Night’s Dream', 'Sonnets'],
  },
];
