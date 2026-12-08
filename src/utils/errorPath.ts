import type { ValidationError } from '../types';

/** 把 path 变成稳定的 DOM testid，例如 products[0].floorAmountCents -> cell-products-0-floorAmountCents。 */
export function cellTestId(path: string): string {
  return `cell-${path.replace(/[.[\]]+/g, '-')}`;
}

/** 同一路径可能带多条错误（例如必填 + 范围），按路径归组后交给单元格一次性展示。 */
export function groupErrorsByPath(errors: ValidationError[]): Record<string, string[]> {
  const grouped: Record<string, string[]> = {};
  for (const error of errors) {
    const bucket = grouped[error.path];
    if (bucket) bucket.push(error.message);
    else grouped[error.path] = [error.message];
  }
  return grouped;
}

export function countErrorPaths(errors: ValidationError[]): number {
  return new Set(errors.map((error) => error.path)).size;
}
