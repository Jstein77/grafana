import fs from 'fs';
import path from 'path';

import { NewThemeOptionsSchema } from './createTheme';
import { getBuiltInThemes, getThemeById } from './registry';

const definitionsDir = path.join(__dirname, 'themeDefinitions');

describe('theme registry', () => {
  it.each(fs.readdirSync(definitionsDir).filter((file) => file.endsWith('.json')))(
    '%s is a valid theme definition',
    (file) => {
      const json = JSON.parse(fs.readFileSync(path.join(definitionsDir, file), 'utf8'));
      const result = NewThemeOptionsSchema.safeParse(json);
      expect(result.error).toBeUndefined();
    }
  );

  it('builds the SpaceX AI theme', () => {
    const theme = getThemeById('spacexai');
    expect(theme.name).toBe('SpaceX AI');
    expect(theme.isDark).toBe(true);
    expect(theme.colors.primary.main).toBe('#FF5A1F');
    expect(theme.colors.primary.contrastText).toBe('#000000');
    expect(theme.colors.background.canvas).toBe('#050505');
  });

  it('only includes allowed extra themes, after the built-in themes', () => {
    const themes = getBuiltInThemes(['spacexai']);
    const ids = themes.map((theme) => theme.id);

    expect(ids).toEqual(['dark', 'light', 'system', 'spacexai']);
    expect(themes[3].isExtra).toBe(true);
  });
});
