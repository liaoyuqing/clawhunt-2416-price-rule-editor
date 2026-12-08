import { describe, expect, it } from 'vitest';
import { centsToInput, formatCents, parseYuanToCents } from './money';

describe('parseYuanToCents', () => {
  it('把 12.34 元精确解析为 1234 分', () => {
    expect(parseYuanToCents('12.34')).toBe(1234);
  });

  it('整数、一位小数与零都按分补齐', () => {
    expect(parseYuanToCents('12')).toBe(1200);
    expect(parseYuanToCents('12.3')).toBe(1230);
    expect(parseYuanToCents('0')).toBe(0);
    expect(parseYuanToCents('0.05')).toBe(5);
  });

  it('容忍首尾空格', () => {
    expect(parseYuanToCents(' 12.34 ')).toBe(1234);
  });

  it('拒绝三位小数、负号、空串和非数字', () => {
    expect(parseYuanToCents('12.345')).toBeNull();
    expect(parseYuanToCents('-1.00')).toBeNull();
    expect(parseYuanToCents('')).toBeNull();
    expect(parseYuanToCents('abc')).toBeNull();
    expect(parseYuanToCents('1,234.00')).toBeNull();
  });

  it('大额金额仍是安全整数', () => {
    expect(parseYuanToCents('999999999.99')).toBe(99999999999);
    expect(Number.isSafeInteger(parseYuanToCents('999999999.99') as number)).toBe(true);
  });

  it('十进制小数点不会引入浮点误差', () => {
    // 12.34 * 100 在 IEEE754 下是 1233.9999999999998，字符串解析必须避开它
    expect(parseYuanToCents('12.34')).not.toBe(Math.round(12.34 * 100) - 1);
    expect(parseYuanToCents('0.29')).toBe(29);
    expect(parseYuanToCents('1.15')).toBe(115);
  });
});

describe('centsToInput / formatCents', () => {
  it('把整数分格式化回两位小数的元', () => {
    expect(centsToInput(1234)).toBe('12.34');
    expect(centsToInput(0)).toBe('0.00');
    expect(centsToInput(100)).toBe('1.00');
  });

  it('对比视图展示时带货币单位', () => {
    expect(formatCents(1280000)).toBe('12800.00 元');
  });
});
