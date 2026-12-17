import { getSelectableThemes } from './getSelectableThemes';

describe('getSelectableThemes', () => {
  it('lists the SpaceX AI theme after the built-in themes', () => {
    const themes = getSelectableThemes();
    const ids = themes.map((t) => t.id);

    expect(ids).toContain('spacexai');
    expect(ids.slice(0, 3)).toEqual(expect.arrayContaining(['dark', 'light', 'system']));
    expect(themes.find((t) => t.id === 'spacexai')?.isExtra).toBe(true);
  });
});
