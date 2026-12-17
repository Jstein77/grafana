import { getSelectableThemes } from './getSelectableThemes';

describe('getSelectableThemes', () => {
  it('includes the SpaceX AI theme as an extra theme', () => {
    const spacexai = getSelectableThemes().find((theme) => theme.id === 'spacexai');

    expect(spacexai).toMatchObject({ name: 'SpaceX AI', isExtra: true });
  });
});
