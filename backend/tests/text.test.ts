import { describe, expect, test } from 'bun:test';
import { stripGameMarkup, toSlug } from '../src/utils/text';

describe('text utilities', () => {
  test('toSlug normalizes apostrophes and spaces cleanly', () => {
    expect(toSlug("Gladiator's Finale")).toBe('gladiators-finale');
    expect(toSlug('Kamisato Ayaka')).toBe('kamisato-ayaka');
  });

  test('stripGameMarkup removes game color tags and escaped newlines', () => {
    expect(
      stripGameMarkup('<color=#FFD780FF>Normal Attack</color>\\nDeals <color=#FF9999FF>Pyro DMG</color>.'),
    ).toBe('Normal Attack\nDeals Pyro DMG.');
  });
});
