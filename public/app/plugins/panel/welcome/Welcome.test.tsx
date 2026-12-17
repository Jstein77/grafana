import { render, screen } from '@testing-library/react';

import { PanelPlugin } from '@grafana/data';

import { WelcomeBanner } from './Welcome';
import { plugin } from './module';

describe('WelcomeBanner', () => {
  it('renders the welcome heading', () => {
    render(<WelcomeBanner />);

    expect(screen.getByRole('heading', { level: 1, name: 'Welcome to Grafana' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 2, name: 'Need help?' })).toBeInTheDocument();
  });

  it.each([
    ['Documentation', 'https://grafana.com/docs/grafana/latest'],
    ['Tutorials', 'https://grafana.com/tutorials'],
    ['Community', 'https://community.grafana.com'],
    ['Public Slack', 'http://slack.grafana.com'],
  ])('links to %s with the getting started UTM source', (name, href) => {
    render(<WelcomeBanner />);

    const link = screen.getByRole('link', { name: new RegExp(name) });
    expect(link).toHaveAttribute('href', `${href}?utm_source=grafana_gettingstarted`);
    expect(link).toHaveAttribute('target', '_blank');
  });

  it('renders exactly four help links', () => {
    render(<WelcomeBanner />);

    expect(screen.getAllByRole('link')).toHaveLength(4);
  });
});

describe('welcome module', () => {
  it('exports a PanelPlugin without padding', () => {
    expect(plugin).toBeInstanceOf(PanelPlugin);
    expect(plugin.panel).toBe(WelcomeBanner);
    expect(plugin.noPadding).toBe(true);
  });
});
