import { PanelOptionsEditorBuilder, PanelPlugin, standardEditorsRegistry } from '@grafana/data';
import { getAllOptionEditors } from 'app/core/components/OptionsUI/registry';

import { DebugPanel } from './DebugPanel';
import { plugin } from './module';
import { DebugMode, type Options } from './panelcfg.gen';

standardEditorsRegistry.setInit(getAllOptionEditors);

function buildItems() {
  const builder = new PanelOptionsEditorBuilder<Options>();
  plugin.getPanelOptionsSupplier()(builder, { data: [] });
  return builder.getItems();
}

function getItem(path: string) {
  const item = buildItems().find((i) => i.path === path);
  if (!item) {
    throw new Error(`option ${path} not registered`);
  }
  return item;
}

describe('debug module', () => {
  it('exports a PanelPlugin that renders the DebugPanel', () => {
    expect(plugin).toBeInstanceOf(PanelPlugin);
    expect(plugin.panel).toBe(DebugPanel);
  });

  it('registers the expected options', () => {
    expect(buildItems().map((i) => i.path)).toEqual([
      'mode',
      'stateView',
      'counters.render',
      'counters.dataChanged',
      'counters.schemaChanged',
      'dashboardUID',
    ]);
  });

  it('defaults to render mode', () => {
    expect(getItem('mode').defaultValue).toBe(DebugMode.Render);
  });

  it('offers every debug mode', () => {
    const values = getItem('mode').settings.options.map((o: { value: DebugMode }) => o.value);
    expect(new Set(values)).toEqual(new Set(Object.values(DebugMode)));
  });

  it.each(['counters.render', 'counters.dataChanged', 'counters.schemaChanged'])(
    'enables %s by default and only shows it in render mode',
    (path) => {
      const item = getItem(path);
      expect(item.defaultValue).toBe(true);
      expect(item.showIf?.({ mode: DebugMode.Render }, undefined)).toBe(true);
      expect(item.showIf?.({ mode: DebugMode.Events }, undefined)).toBe(false);
    }
  );

  it('only shows the state view editor in state mode', () => {
    const item = getItem('stateView');
    expect(item.showIf?.({ mode: DebugMode.State }, undefined)).toBe(true);
    expect(item.showIf?.({ mode: DebugMode.Render }, undefined)).toBe(false);
  });
});
