/**
 * 金额在界面上按「元」展示、保留 2 位小数，提交给接口时转换为整数「分」。
 * 解析只用字符串运算，不经过浮点数，避免 12.34 * 100 = 1233.9999 这类误差。
 */
const YUAN_PATTERN = /^\d{1,9}(\.\d{1,2})?$/;

export function parseYuanToCents(raw: string): number | null {
  const text = raw.trim();
  if (!YUAN_PATTERN.test(text)) return null;
  const [whole, fraction = ''] = text.split('.');
  const cents = Number(whole) * 100 + Number(fraction.padEnd(2, '0'));
  return Number.isSafeInteger(cents) ? cents : null;
}

/** 1234 -> "12.34"，用于把接口返回的整数分填回输入框。 */
export function centsToInput(cents: number): string {
  if (!Number.isFinite(cents)) return '0.00';
  return (cents / 100).toFixed(2);
}

/** 12.34 元；用于对比视图与只读展示。 */
export function formatCents(cents: number): string {
  return `${centsToInput(cents)} 元`;
}
