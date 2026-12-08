import type { ValidationError } from '../types';
import { describePath, type FlatCell } from '../utils/flatten';

export interface ErrorBannerProps {
  errors: ValidationError[];
  cells: FlatCell[];
}

/** 顶部汇总：错误数量 + 每条错误的中文单元格定位 + 原始 path。 */
export function ErrorBanner({ errors, cells }: ErrorBannerProps) {
  if (errors.length === 0) return null;
  return (
    <section className="pr-banner pr-banner--error" role="alert" data-testid="error-summary">
      <p className="pr-banner__title">
        接口返回 422：共 <strong data-testid="error-count">{errors.length}</strong> 处校验错误
      </p>
      <ul className="pr-banner__list">
        {errors.map((error, index) => (
          <li key={`${error.path}-${index}`} data-testid={`error-item-${index}`}>
            <span className="pr-banner__where">{describePath(error.path, cells)}</span>
            <span className="pr-banner__message">{error.message}</span>
            <code className="pr-banner__path">{error.path}</code>
          </li>
        ))}
      </ul>
    </section>
  );
}
