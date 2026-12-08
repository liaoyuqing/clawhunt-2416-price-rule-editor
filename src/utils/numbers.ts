export interface IntegerRange {
  min?: number;
  max?: number;
}

/** 严格整数解析：只接受十进制整数串，返回 null 表示输入不合法。 */
export function parseIntegerInput(raw: string, range: IntegerRange = {}): number | null {
  const text = raw.trim();
  if (!/^-?\d{1,6}$/.test(text)) return null;
  const value = Number(text);
  if (!Number.isInteger(value)) return null;
  if (range.min !== undefined && value < range.min) return null;
  if (range.max !== undefined && value > range.max) return null;
  return value;
}
