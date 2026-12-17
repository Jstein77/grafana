import { getBuiltInThemes, getThemeById } from './registry';

describe('theme registry', () => {
  describe('SpaceX AI theme', () => {
    it('builds a dark theme with near-black backgrounds and an orange accent', () => {
      const theme = getThemeById('spacexai');

      expect(theme.name).toBe('SpaceX AI');
      expect(theme.isDark).toBe(true);
      expect(theme.colors.background.canvas).toBe('#050505');
      expect(theme.colors.background.primary).toBe('#0F0F10');
      expect(theme.colors.text.primary).toBe('#F5F5F5');
      expect(theme.colors.primary.main).toBe('#FF5A1F');
    });

    it('is registered as an extra theme', () => {
      const themes = getBuiltInThemes(['spacexai']);
      const spacexai = themes.find((t) => t.id === 'spacexai');

      expect(spacexai).toBeDefined();
      expect(spacexai?.isExtra).toBe(true);
      expect(spacexai?.name).toBe('SpaceX AI');
    });

    it('is hidden when not in the allowed extras', () => {
      const themes = getBuiltInThemes([]);

      expect(themes.find((t) => t.id === 'spacexai')).toBeUndefined();
    });
  });
});
