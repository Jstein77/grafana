import { act, render, screen } from '@testing-library/react';
import { Observable } from 'rxjs';

import { DataHoverEvent, DataSelectEvent, type EventBus, EventBusSrv } from '@grafana/data';

import { EventBusLoggerPanel } from './EventBusLogger';

function publishHover(eventBus: EventBus, x: number) {
  const event = new DataHoverEvent({ point: {} });
  // The logger reads the coordinates straight off the payload
  Object.assign(event.payload, { x, y: x * 2 });
  Object.assign(event, { origin: { path: 'panel-1' } });
  act(() => eventBus.publish(event));
}

describe('EventBusLoggerPanel', () => {
  it('logs hover events with their origin and coordinates', () => {
    const eventBus = new EventBusSrv();
    render(<EventBusLoggerPanel eventBus={eventBus} />);

    publishHover(eventBus, 5);

    expect(screen.getByText(`"panel-1" ${DataHoverEvent.type} / X:5 / Y:10`)).toBeInTheDocument();
  });

  it('logs select events', () => {
    const eventBus = new EventBusSrv();
    render(<EventBusLoggerPanel eventBus={eventBus} />);

    act(() => eventBus.publish(new DataSelectEvent({ point: {} })));

    expect(screen.getByText(new RegExp(DataSelectEvent.type))).toBeInTheDocument();
  });

  it('shows the newest event first and keeps only the last 40', () => {
    const eventBus = new EventBusSrv();
    const { container } = render(<EventBusLoggerPanel eventBus={eventBus} />);

    for (let i = 1; i <= 45; i++) {
      publishHover(eventBus, i);
    }

    const entries = screen.getAllByText(new RegExp(DataHoverEvent.type));
    expect(entries).toHaveLength(40);
    expect(entries[0]).toHaveTextContent('X:45');
    expect(entries[39]).toHaveTextContent('X:6');
    expect(container).not.toHaveTextContent('X:5 ');
  });

  it('unsubscribes from the event bus on unmount', () => {
    const eventBus = new EventBusSrv();
    const teardown = jest.fn();
    jest.spyOn(eventBus, 'getStream').mockImplementation(() => new Observable(() => teardown));
    const { unmount } = render(<EventBusLoggerPanel eventBus={eventBus} />);

    expect(teardown).not.toHaveBeenCalled();

    unmount();

    expect(teardown).toHaveBeenCalledTimes(3);
  });
});
