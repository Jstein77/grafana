import { fireEvent, render, screen } from '@testing-library/react';

import { EventBusSrv, type PanelOptionsEditorProps } from '@grafana/data';
import { type PanelContext, PanelContextProvider } from '@grafana/ui';

import { getPanelProps } from '../test-utils';

import { StateView, StateViewEditor } from './StateView';
import { DebugMode, type Options } from './panelcfg.gen';

function renderStateView(context: Partial<PanelContext>) {
  const panelContext: PanelContext = { eventsScope: 'test', eventBus: new EventBusSrv(), ...context };
  return render(
    <PanelContextProvider value={panelContext}>
      <StateView {...getPanelProps<Options>({ mode: DebugMode.State })} />
    </PanelContextProvider>
  );
}

describe('StateView', () => {
  it('shows the current instance state name', () => {
    renderStateView({ instanceState: { name: 'my state' }, onInstanceStateChange: jest.fn() });

    expect(screen.getByRole('textbox', { name: 'State name' })).toHaveValue('my state');
  });

  it('shows an empty input when there is no instance state', () => {
    renderStateView({ onInstanceStateChange: jest.fn() });

    expect(screen.getByRole('textbox', { name: 'State name' })).toHaveValue('');
  });

  it('updates the instance state when the name changes', () => {
    const onInstanceStateChange = jest.fn();
    renderStateView({ onInstanceStateChange });

    fireEvent.change(screen.getByRole('textbox', { name: 'State name' }), { target: { value: 'renamed' } });

    expect(onInstanceStateChange).toHaveBeenCalledWith({ name: 'renamed' });
  });
});

describe('StateViewEditor', () => {
  it('shows the current instance state name', () => {
    const props = {
      value: '',
      onChange: jest.fn(),
      item: { id: 'stateView', name: 'State view' },
      context: { data: [], instanceState: { name: 'shared' } },
    } as unknown as PanelOptionsEditorProps<string>;

    render(<StateViewEditor {...props} />);

    expect(screen.getByText(/Current value: shared/)).toBeInTheDocument();
  });
});
