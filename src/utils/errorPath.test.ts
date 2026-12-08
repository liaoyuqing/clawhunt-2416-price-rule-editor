import { describe, expect, it } from 'vitest';
import { cellTestId, countErrorPaths, groupErrorsByPath } from './errorPath';

describe('errorPath', () => {
  it('把接口 path 转成稳定的 DOM testid', () => {
    expect(cellTestId('products[1].floorAmountCents')).toBe('cell-products-1-floorAmountCents');
    expect(cellTestId('freeRent.capDays')).toBe('cell-freeRent-capDays');
    expect(cellTestId('depositMonths')).toBe('cell-depositMonths');
  });

  it('同一路径的多条错误归到一组', () => {
    const grouped = groupErrorsByPath([
      { path: 'products[0].floorAmountCents', message: '底价必须大于 0' },
      { path: 'products[0].floorAmountCents', message: '底价必须低于标准月单价' },
      { path: 'depositMonths', message: '押金月数需在 0–6 之间' }
    ]);
    expect(grouped['products[0].floorAmountCents']).toHaveLength(2);
    expect(grouped.depositMonths).toEqual(['押金月数需在 0–6 之间']);
  });

  it('错误路径去重计数', () => {
    expect(
      countErrorPaths([
        { path: 'a', message: '1' },
        { path: 'a', message: '2' },
        { path: 'b', message: '3' }
      ])
    ).toBe(2);
  });
});
