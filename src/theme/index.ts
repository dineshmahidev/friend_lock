export { colors, gradients } from './colors';
export type { ColorToken } from './colors';
export { layout, spacing } from './spacing';
export { radius } from './radius';
export { fonts, typography } from './typography';
export type { TypographyToken } from './typography';

import { colors } from './colors';

/** Absolute fill helper (StyleSheet.absoluteFillObject was removed in RN 0.88 types). */
export const fill = {
  position: 'absolute',
  top: 0,
  left: 0,
  right: 0,
  bottom: 0,
} as const;

/** Soft elevation for white cards floating on the dark stage. */
export const shadows = {
  card: {
    shadowColor: '#111015',
    shadowOpacity: 0.28,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 10 },
    elevation: 8,
  },
  soft: {
    shadowColor: '#111015',
    shadowOpacity: 0.16,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
    elevation: 4,
  },
  brand: {
    shadowColor: colors.primary,
    shadowOpacity: 0.45,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 8 },
    elevation: 10,
  },
} as const;
