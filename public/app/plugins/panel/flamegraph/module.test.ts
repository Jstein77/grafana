import {
  createDataFrame,
  FieldConfigProperty,
  FieldType,
  getPanelDataSummary,
  PanelPlugin,
  type PanelPluginVisualizationSuggestion,
  standardEditorsRegistry,
  standardFieldConfigEditorRegistry,
} from '@grafana/data';
import { getAllOptionEditors, getAllStandardFieldConfigs } from 'app/core/components/OptionsUI/registry';

import { FlameGraphPanel } from './FlameGraphPanel';
import { plugin } from './module';
import { type Options } from './types';

standardEditorsRegistry.setInit(getAllOptionEditors);
standardFieldConfigEditorRegistry.setInit(getAllStandardFieldConfigs);

const flameFrame = createDataFrame({
  fields: [
    { name: 'level', type: FieldType.number, values: [0] },
    { name: 'value', type: FieldType.number, values: [100] },
    { name: 'self', type: FieldType.number, values: [100] },
    { name: 'label', type: FieldType.string, values: ['total'] },
  ],
});

const timeSeriesFrame = createDataFrame({
  fields: [
    { name: 'time', type: FieldType.time, values: [1, 2] },
    { name: 'value', type: FieldType.number, values: [1, 2] },
  ],
});

describe('flamegraph module', () => {
  it('exports a PanelPlugin that renders the FlameGraphPanel', () => {
    expect(plugin).toBeInstanceOf(PanelPlugin);
    expect(plugin.panel).toBe(FlameGraphPanel);
  });

  it('only keeps the unit and decimals standard options', () => {
    const standardOptions = plugin.fieldConfigRegistry
      .list()
      .map((item) => item.id)
      .filter((id) => Object.values<string>(FieldConfigProperty).includes(id));

    expect(standardOptions.sort()).toEqual([FieldConfigProperty.Decimals, FieldConfigProperty.Unit]);
  });

  it('does not suggest itself for data without flame graph fields', () => {
    expect(plugin.getSuggestions(getPanelDataSummary([timeSeriesFrame]))).toBeUndefined();
    expect(plugin.getSuggestions(getPanelDataSummary([]))).toBeUndefined();
  });

  it('suggests itself when any frame has flame graph fields', () => {
    const suggestions = plugin.getSuggestions(getPanelDataSummary([timeSeriesFrame, flameFrame]));

    expect(suggestions).toHaveLength(1);
  });

  it('previews the suggestion as a flame graph only', () => {
    const [suggestion] = plugin.getSuggestions(getPanelDataSummary([flameFrame])) ?? [];
    const preview: PanelPluginVisualizationSuggestion<Options> = { ...suggestion, options: undefined };

    suggestion.cardOptions?.previewModifier?.(preview);

    expect(preview.options).toEqual({ showFlameGraphOnly: true });
  });
});
