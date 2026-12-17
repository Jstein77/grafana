import { act, render, screen } from '@testing-library/react';
import { Observable } from 'rxjs';

import {
  DataHoverClearEvent,
  DataHoverEvent,
  type EventBus,
  EventBusSrv,
  LegacyGraphHoverClearEvent,
  LegacyGraphHoverEvent,
} from '@grafana/data';

import { CursorView } from './CursorView';

function publishFrom(eventBus: EventBus, event: DataHoverEvent | DataHoverClearEvent, path: string) {
  Object.assign(event, { origin: { path } });
  act(() => eventBus.publish(event));
}

describe('CursorView', () => {
  it('shows a placeholder until an event is received', () => {
    render(<CursorView eventBus={new EventBusSrv()} />);

    expect(screen.getByText('No events yet')).toBeInTheDocument();
  });

  it('shows the origin, type and point of a hover event', () => {
    const eventBus = new EventBusSrv();
    render(<CursorView eventBus={eventBus} />);

    publishFrom(eventBus, new DataHoverEvent({ point: { time: 42 } }), 'panel-1');

    expect(screen.getByRole('heading', { name: 'event.origin: panel-1' })).toBeInTheDocument();
    expect(screen.getByText(`event.type: ${DataHoverEvent.type}`)).toBeInTheDocument();
    expect(screen.getByText(/"time": 42/)).toBeInTheDocument();
  });

  it('shows the latest event, including clear events', () => {
    const eventBus = new EventBusSrv();
    render(<CursorView eventBus={eventBus} />);

    publishFrom(eventBus, new DataHoverEvent({ point: {} }), 'panel-1');
    publishFrom(eventBus, new DataHoverClearEvent(), 'panel-2');

    expect(screen.getByRole('heading', { name: 'event.origin: panel-2' })).toBeInTheDocument();
    expect(screen.getByText(`event.type: ${DataHoverClearEvent.type}`)).toBeInTheDocument();
  });

  it.each([
    ['legacy hover', new LegacyGraphHoverEvent({ point: {}, pos: {}, panel: { id: 1 } })],
    ['legacy hover clear', new LegacyGraphHoverClearEvent()],
  ])('listens to %s events', (_, event) => {
    const eventBus = new EventBusSrv();
    render(<CursorView eventBus={eventBus} />);

    act(() => eventBus.publish(event));

    expect(screen.getByText(`event.type: ${event.type}`)).toBeInTheDocument();
  });

  it('unsubscribes from the event bus on unmount', () => {
    const eventBus = new EventBusSrv();
    const teardown = jest.fn();
    jest.spyOn(eventBus, 'getStream').mockImplementation(() => new Observable(() => teardown));
    const { unmount } = render(<CursorView eventBus={eventBus} />);

    expect(teardown).not.toHaveBeenCalled();

    unmount();

    expect(teardown).toHaveBeenCalledTimes(4);
  });
});
