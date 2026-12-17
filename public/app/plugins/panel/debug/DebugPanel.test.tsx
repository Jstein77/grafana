import { render, screen } from '@testing-library/react';

import { EventBusSrv } from '@grafana/data';

import { getPanelProps } from '../test-utils';

import { DebugPanel } from './DebugPanel';
import { DebugMode, type Options } from './panelcfg.gen';

jest.mock('./RenderInfoViewer', () => ({
  RenderInfoViewer: () => <div data-testid="render-info-viewer" />,
}));
jest.mock('./EventBusLogger', () => ({
  EventBusLoggerPanel: () => <div data-testid="event-bus-logger" />,
}));
jest.mock('./CursorView', () => ({
  CursorView: () => <div data-testid="cursor-view" />,
}));
jest.mock('./StateView', () => ({
  StateView: () => <div data-testid="state-view" />,
}));

function renderDebugPanel(mode: DebugMode) {
  const props = getPanelProps<Options>({ mode }, { eventBus: new EventBusSrv() });
  return render(<DebugPanel {...props} />);
}

describe('DebugPanel', () => {
  it.each([
    [DebugMode.Render, 'render-info-viewer'],
    [DebugMode.Events, 'event-bus-logger'],
    [DebugMode.Cursor, 'cursor-view'],
    [DebugMode.State, 'state-view'],
  ])('renders the %s view', (mode, testId) => {
    renderDebugPanel(mode);

    expect(screen.getByTestId(testId)).toBeInTheDocument();
  });

  it('falls back to the render view for an unknown mode', () => {
    renderDebugPanel('unknown' as DebugMode);

    expect(screen.getByTestId('render-info-viewer')).toBeInTheDocument();
  });

  it('throws in throw error mode', () => {
    jest.spyOn(console, 'error').mockImplementation(() => {});

    expect(() => renderDebugPanel(DebugMode.ThrowError)).toThrow('I failed you');

    jest.mocked(console.error).mockRestore();
  });
});
