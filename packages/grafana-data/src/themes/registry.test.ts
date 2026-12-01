import { NewThemeOptionsSchema } from './createTheme';
import { getBuiltInThemes, getThemeById } from './registry';
import spacexai from './themeDefinitions/spacexai.json';

describe('theme registry', () => {
  describe('SpaceX AI theme', () => {
    it('has a valid theme definition', () => {
      expect(NewThemeOptionsSchema.safeParse(spacexai).success).toBe(true);
    });

    it('is listed as an extra theme when allowed', () => {
      const theme = getBuiltInThemes(['spacexai']).find((item) => item.id === 'spacexai');

      expect(theme).toMatchObject({ id: 'spacexai', name: 'SpaceX AI', isExtra: true });
    });

    it('is not listed when not allowed', () => {
      expect(getBuiltInThemes([]).map((item) => item.id)).not.toContain('spacexai');
    });

    it('builds a dark theme with the launch-control palette', () => {
      const theme = getThemeById('spacexai');

      expect(theme.name).toBe('SpaceX AI');
      expect(theme.isDark).toBe(true);
      expect(theme.colors.background.canvas).toBe('#000000');
      expect(theme.colors.primary.main).toBe('#FF5A1F');
    });
  });
});
