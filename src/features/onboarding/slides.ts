import { portrait } from '@/utils/images';

export type OnboardingSlide = {
  id: string;
  eyebrow: string;
  title: string;
  description: string;
  /** Collage imagery: one tall lead photo + two supporting photos. */
  photos: [string, string, string];
};

export const slides: OnboardingSlide[] = [
  {
    id: 'discover',
    eyebrow: 'Discover',
    title: 'Find your people, not just matches',
    description:
      'Swipe through real personalities nearby. Shared interests first, small talk never.',
    photos: [
      portrait('1534528741775-53994a69daeb', 700, 950),
      portrait('1506794778202-cad84cf45f1d', 500, 500),
      portrait('1524504388940-b1c1722653e1', 500, 500),
    ],
  },
  {
    id: 'lock',
    eyebrow: 'Friend Lock',
    title: 'Lock in plans that actually happen',
    description:
      'Chat, send voice notes and move the conversation from the app to real life.',
    photos: [
      portrait('1529626455594-4ff0802cfb7e', 700, 950),
      portrait('1544005313-94ddf0286df2', 500, 500),
      portrait('1494790108377-be9c29b29330', 500, 500),
    ],
  },
  {
    id: 'live',
    eyebrow: 'Live rooms',
    title: 'Drop into rooms and just talk',
    description:
      'Vinyl nights, first date confessions, 3AM overthinkers. Join with one tap.',
    photos: [
      portrait('1517841905240-472988babdf9', 700, 950),
      portrait('1500648767791-00dcc994a43e', 500, 500),
      portrait('1531123897727-8f129e1688ce', 500, 500),
    ],
  },
];
