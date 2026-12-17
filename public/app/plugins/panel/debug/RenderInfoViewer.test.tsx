import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { type DataFrame, FieldType, type PanelProps, toDataFrame } from '@grafana/data';

import { getPanelProps } from '../test-utils';

import { RenderInfoViewer } from './RenderInfoViewer';
import { DebugMode, type Options } from './panelcfg.gen';

const allCounters = { render: true, dataChanged: true, schemaChanged: true };

const numberFrame = toDataFrame({
  name: 'metrics',
  fields: [
    { name: 'time', type: FieldType.time, values: [1, 2, 3] },
    { name: 'value', type: FieldType.number, values: [10, 20, null] },
  ],
});

function buildProps(series: DataFrame[], counters: Options['counters'] = allCounters): PanelProps<Options> {
  const props = getPanelProps<Options>({ mode: DebugMode.Render, counters });
  return { ...props, data: { ...props.data, series } };
}

describe('RenderInfoViewer', () => {
  it('lists each frame with its fields, types and last non-null values', () => {
    render(<RenderInfoViewer {...buildProps([numberFrame])} />);

    expect(screen.getByRole('heading', { name: 'metrics (3)' })).toBeInTheDocument();

    const rows = screen.getAllByRole('row').map((row) => row.textContent);
    expect(rows).toEqual(['FieldTypeLast', 'timetime3', 'valuenumber20']);
  });

  it('counts renders and data changes', () => {
    const { rerender } = render(<RenderInfoViewer {...buildProps([numberFrame])} />);

    expect(screen.getByText(/Render: 1/)).toBeInTheDocument();
    expect(screen.getByText(/Data: 0/)).toBeInTheDocument();

    rerender(<RenderInfoViewer {...buildProps([numberFrame])} />);

    expect(screen.getByText(/Render: 2/)).toBeInTheDocument();
    expect(screen.getByText(/Data: 1/)).toBeInTheDocument();
    expect(screen.getByText(/Schema: 0/)).toBeInTheDocument();
  });

  it('counts schema changes when the frame structure changes', () => {
    const { rerender } = render(<RenderInfoViewer {...buildProps([numberFrame])} />);

    const stringFrame = toDataFrame({ fields: [{ name: 'label', type: FieldType.string, values: ['a'] }] });
    rerender(<RenderInfoViewer {...buildProps([stringFrame])} />);

    expect(screen.getByText(/Schema: 1/)).toBeInTheDocument();
  });

  it('does not count schema changes when that counter is disabled', () => {
    const counters = { render: true, dataChanged: true, schemaChanged: false };
    const instance = { current: null as RenderInfoViewer | null };
    const { rerender } = render(<RenderInfoViewer ref={instance} {...buildProps([numberFrame], counters)} />);

    const stringFrame = toDataFrame({ fields: [{ name: 'label', type: FieldType.string, values: ['a'] }] });
    rerender(<RenderInfoViewer ref={instance} {...buildProps([stringFrame], counters)} />);

    expect(screen.queryByText(/Schema:/)).not.toBeInTheDocument();
    expect(instance.current?.counters.schemaChanged).toBe(0);
  });

  it.each([
    ['disabled', { render: false, dataChanged: false, schemaChanged: false }],
    ['not configured', undefined],
  ])('hides counters when they are %s', (_, counters) => {
    const props = getPanelProps<Options>({ mode: DebugMode.Render, counters });
    render(<RenderInfoViewer {...props} />);

    expect(screen.queryByText(/Render:/)).not.toBeInTheDocument();
    expect(screen.queryByText(/Data:/)).not.toBeInTheDocument();
    expect(screen.queryByText(/Schema:/)).not.toBeInTheDocument();
    expect(screen.getByText(/Time: \d+ms/)).toBeInTheDocument();
  });

  it('resets the counters', async () => {
    const { rerender } = render(<RenderInfoViewer {...buildProps([numberFrame])} />);
    rerender(<RenderInfoViewer {...buildProps([numberFrame])} />);

    await userEvent.click(screen.getByRole('button', { name: 'Step back' }));

    expect(screen.getByText(/Render: 1/)).toBeInTheDocument();
    expect(screen.getByText(/Data: 0/)).toBeInTheDocument();
  });
});
