import { afterEach, describe, expect, it } from 'vitest';

import { chartReanchorSettled, useChartReanchorStatus } from '../chartReanchorStatus';

const { begin, settle } = useChartReanchorStatus.getState();

/** True when the wait is over by the time every promise that can settle has. */
async function isSettled(chartId: string): Promise<boolean> {
  let settled = false;
  void chartReanchorSettled(chartId).then(() => void (settled = true));
  await new Promise((resolve) => setTimeout(resolve));
  return settled;
}

describe('chartReanchorSettled', () => {
  afterEach(() => useChartReanchorStatus.setState({ pendingAttempts: new Map() }));

  it('is over at once when the chart is not being refreshed', async () => {
    begin('another chart', 'day 1');
    expect(await isSettled('chart')).toBe(true);
  });

  it('lasts until every attempt to refresh this chart is over', async () => {
    begin('chart', 'day 1');
    begin('chart', 'day 2');
    const waiting = chartReanchorSettled('chart');
    settle('chart', 'day 1');
    expect(await isSettled('chart')).toBe(false);
    settle('chart', 'day 2');
    await expect(waiting).resolves.toBeUndefined();
  });
});
