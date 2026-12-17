import { render, screen } from '@testing-library/react';

import { createDataFrame, type DataFrame, FieldType } from '@grafana/data';
import { type FlameGraph } from '@grafana/flamegraph';
import { reportInteraction } from '@grafana/runtime';

import { getPanelProps } from '../test-utils';

import { FlameGraphPanel } from './FlameGraphPanel';
import { type Options } from './types';

type FlameGraphProps = Parameters<typeof FlameGraph>[0];

const mockFlameGraph = jest.fn((_props: FlameGraphProps) => <div data-testid="flame-graph" />);

jest.mock('@grafana/flamegraph', () => ({
  ...jest.requireActual('@grafana/flamegraph'),
  FlameGraph: (props: FlameGraphProps) => mockFlameGraph(props),
}));

jest.mock('@grafana/runtime', () => ({
  ...jest.requireActual('@grafana/runtime'),
  reportInteraction: jest.fn(),
}));

const validFrame = createDataFrame({
  fields: [
    { name: 'level', type: FieldType.number, values: [0, 1] },
    { name: 'value', type: FieldType.number, values: [100, 50] },
    { name: 'self', type: FieldType.number, values: [50, 50] },
    { name: 'label', type: FieldType.string, values: ['total', 'child'] },
  ],
});

function renderPanel(frame: DataFrame, options: Options = {}) {
  const props = getPanelProps<Options>(options);
  render(<FlameGraphPanel {...props} data={{ ...props.data, series: [frame] }} />);
}

function lastFlameGraphProps(): FlameGraphProps {
  return mockFlameGraph.mock.calls[mockFlameGraph.mock.calls.length - 1][0];
}

describe('FlameGraphPanel', () => {
  afterEach(() => {
    jest.clearAllMocks();
  });

  it('renders the flame graph with the first frame', () => {
    renderPanel(validFrame);

    expect(screen.getByTestId('flame-graph')).toBeInTheDocument();
    expect(lastFlameGraphProps().data).toBe(validFrame);
    expect(lastFlameGraphProps().stickyHeader).toBe(false);
  });

  it.each([
    [{}, false],
    [{ showFlameGraphOnly: true }, true],
  ])('passes showFlameGraphOnly through for options %o', (options, expected) => {
    renderPanel(validFrame, options);

    expect(lastFlameGraphProps().showFlameGraphOnly).toBe(expected);
  });

  it('shows an error when required fields are missing', () => {
    const frame = createDataFrame({ fields: [{ name: 'level', type: FieldType.number, values: [0] }] });

    renderPanel(frame);

    expect(screen.queryByTestId('flame-graph')).not.toBeInTheDocument();
    expect(screen.getByText(/Data is missing fields: label, value, self/)).toBeInTheDocument();
  });

  it('shows an error when fields have the wrong type', () => {
    const frame = createDataFrame({
      fields: [
        { name: 'level', type: FieldType.string, values: ['0'] },
        { name: 'value', type: FieldType.number, values: [100] },
        { name: 'self', type: FieldType.number, values: [100] },
        { name: 'label', type: FieldType.string, values: ['total'] },
      ],
    });

    renderPanel(frame);

    expect(screen.getByText(/level has type string but should be number/)).toBeInTheDocument();
  });

  it('reports user interactions', () => {
    renderPanel(validFrame);
    const props = lastFlameGraphProps();

    props.onTableSymbolClick?.('symbol');
    props.onViewSelected?.('both');
    props.onTextAlignSelected?.('left');
    props.onTableSort?.('self_desc');

    const calls = jest.mocked(reportInteraction).mock.calls;
    expect(calls.map(([name]) => name)).toEqual([
      'grafana_flamegraph_table_item_selected',
      'grafana_flamegraph_view_selected',
      'grafana_flamegraph_text_align_selected',
      'grafana_flamegraph_table_sort_selected',
    ]);
    expect(calls[1][1]).toEqual(expect.objectContaining({ view: 'both' }));
    expect(calls[2][1]).toEqual(expect.objectContaining({ align: 'left' }));
    expect(calls[3][1]).toEqual(expect.objectContaining({ sort: 'self_desc' }));
  });
});
