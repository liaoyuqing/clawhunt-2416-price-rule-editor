import type { PriceRuleSet, PriceRuleVersion, PublishOutcome, VersionDiff } from '../types';
import type { CreateDraftInput } from './mockServer';
import { mockApi } from './mockServer';

/**
 * 页面唯一的数据出入口。真实后端就绪后在这里换成 fetch 实现即可：
 *   GET  /api/v1/price-rules/versions
 *   POST /api/v1/price-rules/versions                 新建草稿（可带 copy_from_version_id）
 *   POST /api/v1/price-rules/versions/{id}/publish    发布；422 响应体 { errors: [{ path, message }] }
 *   GET  /api/v1/price-rules/versions/diff?left=&right=
 */
export interface PriceRuleApi {
  listVersions(): Promise<PriceRuleVersion[]>;
  createDraft(input: CreateDraftInput): Promise<PriceRuleVersion>;
  publish(versionId: string, rules: PriceRuleSet): Promise<PublishOutcome>;
  diff(leftId: string, rightId: string): Promise<VersionDiff>;
}

export const api: PriceRuleApi = mockApi;
