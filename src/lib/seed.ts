import { CONNECTICUT_GEMS } from './seed-connecticut';
import { LISBON_PHOTOS } from './seed-lisbon-photos';
import type { Gem, RankState } from './types';

// Sample community gems so the app isn't empty on first launch.
// Friends, quotes and scores are placeholder content until real users exist.

const t0 = Date.UTC(2026, 10, 1);

const LISBON: Gem[] = [
  {
    id: 'graca-sunset',
    name: 'Sunset at Miradouro da Graça',
    area: 'Graça',
    city: 'Lisbon',
    country: 'Portugal',
    category: 'Viewpoint',
    tags: ['Golden hour', 'Free', "Locals' spot", 'Date idea'],
    tip: 'Get there 40 min before sunset. The kiosk has cheap wine and the best seat is the low wall on the left.',
    media: [{ kind: 'scene', scene: 'sunset' }, { kind: 'scene', scene: 'river' }, { kind: 'scene', scene: 'tram' }],
    communityScore: 9.4,
    friends: [
      { name: 'Maya', color: '#FF9ACB', rankText: 'ranked it #1 of her Lisbon gems', score: 9.8, quote: 'Get there 40 min before sunset. The kiosk has cheap wine.' },
      { name: 'Dev', color: '#BFA6FF', rankText: 'ranked it #4', score: 8.9, quote: 'Crowded on weekends but worth it.' },
      { name: 'Priya', color: '#9FD8F0', rankText: 'ranked it #2', score: 9.0 },
    ],
    pairWith: { name: 'Fado night in Alfama', distance: '6 min walk', bookQuery: 'fado show Alfama Lisbon' },
    createdAt: t0,
  },
  {
    id: 'manteigaria',
    name: 'Pastéis at Manteigaria',
    area: 'Chiado',
    city: 'Lisbon',
    country: 'Portugal',
    category: 'Bakery',
    tags: ['Cheap', 'Quick stop', 'Food'],
    tip: 'Order two. Eat one standing at the counter while it is still warm.',
    media: [{ kind: 'scene', scene: 'pastry' }],
    communityScore: 9.1,
    friends: [{ name: 'Dev', color: '#BFA6FF', rankText: 'ranked it #2', score: 9.3, quote: 'Better than the famous Belém one. Fight me.' }],
    createdAt: t0 + 1,
  },
  {
    id: 'pink-street',
    name: 'Pink Street at night',
    area: 'Cais do Sodré',
    city: 'Lisbon',
    country: 'Portugal',
    category: 'Nightlife',
    tags: ['Night out', 'With friends'],
    media: [{ kind: 'scene', scene: 'nightlights' }],
    communityScore: 8.3,
    friends: [{ name: 'Priya', color: '#9FD8F0', rankText: 'ranked it #5', score: 8.1 }],
    createdAt: t0 + 2,
  },
  {
    id: 'estufa-fria',
    name: 'Estufa Fria',
    area: 'Parque Eduardo VII',
    city: 'Lisbon',
    country: 'Portugal',
    category: 'Garden',
    tags: ['Rainy day', 'Hidden', 'Calm'],
    tip: 'The hot greenhouse in the back is the best part and most people miss it.',
    media: [{ kind: 'scene', scene: 'garden' }],
    communityScore: 8.8,
    friends: [{ name: 'Jordan', color: '#FFD27A', rankText: 'ranked it #3', score: 8.8 }],
    createdAt: t0 + 3,
  },
  {
    id: 'cascais-walk',
    name: 'Cascais coastal walk',
    area: 'Cascais',
    city: 'Cascais',
    country: 'Portugal',
    category: 'Hike',
    tags: ['Worth the hike', 'Free', 'Golden hour'],
    tip: 'Start at the marina and walk to Boca do Inferno, then keep going if you have time.',
    media: [{ kind: 'scene', scene: 'coast' }],
    communityScore: 8.9,
    friends: [],
    createdAt: t0 + 4,
  },
  {
    id: 'lx-factory',
    name: 'LX Factory Sunday market',
    area: 'Alcântara',
    city: 'Lisbon',
    country: 'Portugal',
    category: 'Market',
    tags: ['Weekend', 'Shopping', 'With friends'],
    media: [{ kind: 'scene', scene: 'market' }],
    communityScore: 8.6,
    friends: [{ name: 'Maya', color: '#FF9ACB', rankText: 'ranked it #6', score: 8.4 }],
    createdAt: t0 + 5,
  },
  {
    id: 'tram-28',
    name: 'Tram 28 at golden hour',
    area: 'Alfama',
    city: 'Lisbon',
    country: 'Portugal',
    category: 'Ride',
    tags: ['Golden hour', 'Classic'],
    tip: 'Board at Martim Moniz to get a seat, and go late afternoon when the queue is shorter.',
    media: [{ kind: 'scene', scene: 'tram' }],
    communityScore: 8.0,
    friends: [],
    createdAt: t0 + 6,
  },
  {
    id: 'belem-bike',
    name: 'Belém riverside bike ride',
    area: 'Belém',
    city: 'Lisbon',
    country: 'Portugal',
    category: 'Activity',
    tags: ['Active', 'Free', 'Date idea'],
    media: [{ kind: 'scene', scene: 'river' }],
    communityScore: 7.9,
    friends: [{ name: 'Jordan', color: '#FFD27A', rankText: 'ranked it #8', score: 7.6 }],
    createdAt: t0 + 7,
  },
];

export const SEED_GEMS: Gem[] = [
  ...CONNECTICUT_GEMS,
  // Lisbon gems get real photos and their region, so "Explore Lisbon" finds Cascais too.
  ...LISBON.map((g) => ({ ...g, region: 'Lisbon', media: LISBON_PHOTOS[g.id]?.length ? LISBON_PHOTOS[g.id] : g.media })),
];

/** A starter list so ranking has something to compare against on first launch. */
export const SEED_RANKS: RankState = {
  loved: ['gillette-castle', 'frank-pepe', 'sleeping-giant', 'uconn-dairy-bar', 'graca-sunset'],
  fine: ['hammonasset', 'tram-28'],
  disliked: [],
};
