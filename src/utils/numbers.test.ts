import { describe, expect, it } from 'vitest';
import { parseIntegerInput } from './numbers';

describe('parseIntegerInput', () => {
  it('接受范围内的整数', () => {
    expect(parseIntegerInput('12', { min: 0, max: 120 })).toBe(12);
    expect(parseIntegerInput('-5', { min: -50, max: 50 })).toBe(-5);
  });

  it('拒绝小数与非法字符', () => {
    expect(parseIntegerInput('5.5')).toBeNull();
    expect(parseIntegerInput('5a')).toBeNull();
    expect(parseIntegerInput('')).toBeNull();
  });

  it('越界返回 null', () => {
    expect(parseIntegerInput('121', { min: 0, max: 120 })).toBeNull();
    expect(parseIntegerInput('-1', { min: 0, max: 120 })).toBeNull();
  });

  it('未给范围时只校验整数形态', () => {
    expect(parseIntegerInput('-12')).toBe(-12);
  });
});
