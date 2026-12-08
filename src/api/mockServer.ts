import type {
  DiffChange,
  PriceRuleSet,
  PriceRuleVersion,
  PublishOutcome,
  ValidationError,
  VersionDiff
} from '../types';
import { flattenRules } from '../utils/flatten';
import { seedVersions } from './seed';

/** 模拟接口延迟，让页面的 loading / 竞态处理和真实后端一致。 */
const LATENCY_MS = 30;

function delay(): Promise<void> {
  return new Promise((resolve) => {
    setTimeout(resolve, LATENCY_MS);
  });
}

function clone<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T;
}

function timestamp(date: Date): string {
  const pad = (input: number) => String(input).padStart(2, '0');
  return [
    date.getFullYear(),
    '-',
    pad(date.getMonth() + 1),
    '-',
    pad(date.getDate()),
    ' ',
    pad(date.getHours()),
    ':',
    pad(date.getMinutes())
  ].join('');
}

/**
 * 接口侧的发布校验：这里刻意只做业务规则（底价低于月单价、档位递增等）。
 * 返回的 path 与表格单元格一一对应，页面据此把错误映射到具体单元格。
 */
export function validateRuleSet(rules: PriceRuleSet): ValidationError[] {
  const errors: ValidationError[] = [];

  rules.products.forEach((product, index) => {
    const base = `products[${index}]`;
    if (!Number.isInteger(product.monthlyAmountCents) || product.monthlyAmountCents <= 0) {
      errors.push({ path: `${base}.monthlyAmountCents`, message: '标准月单价必须大于 0' });
    }
    if (!Number.isInteger(product.floorAmountCents) || product.floorAmountCents <= 0) {
      errors.push({ path: `${base}.floorAmountCents`, message: '底价必须大于 0' });
    } else if (product.floorAmountCents >= product.monthlyAmountCents) {
      errors.push({ path: `${base}.floorAmountCents`, message: '底价必须低于标准月单价' });
    }
    if (!Number.isInteger(product.minLeaseMonths) || product.minLeaseMonths < 1) {
      errors.push({ path: `${base}.minLeaseMonths`, message: '最短租期至少 1 个月' });
    }
    if (!Number.isInteger(product.maxLeaseMonths) || product.maxLeaseMonths > 60) {
      errors.push({ path: `${base}.maxLeaseMonths`, message: '最长租期不超过 60 个月' });
    } else if (product.maxLeaseMonths < product.minLeaseMonths) {
      errors.push({ path: `${base}.maxLeaseMonths`, message: '最长租期不能短于最短租期' });
    }
  });

  if (rules.termTiers.length === 0) {
    errors.push({ path: 'termTiers', message: '至少保留一档租期折扣' });
  }
  rules.termTiers.forEach((tier, index) => {
    const base = `termTiers[${index}]`;
    if (!Number.isInteger(tier.startMonth) || tier.startMonth < 1) {
      errors.push({ path: `${base}.startMonth`, message: '起始月数至少为 1' });
    }
    if (!Number.isInteger(tier.discountPct) || tier.discountPct < 0 || tier.discountPct > 90) {
      errors.push({ path: `${base}.discountPct`, message: '租期折扣需在 0–90% 之间' });
    }
    if (index > 0 && tier.startMonth <= rules.termTiers[index - 1].startMonth) {
      errors.push({ path: `${base}.startMonth`, message: '起始月数必须大于上一档' });
    }
  });

  rules.paymentAdjustments.forEach((item, index) => {
    if (!Number.isInteger(item.adjustPct) || item.adjustPct < -50 || item.adjustPct > 50) {
      errors.push({
        path: `paymentAdjustments[${index}].adjustPct`,
        message: '付款周期调整需在 -50%–50% 之间'
      });
    }
  });

  if (rules.quantityTiers.length === 0) {
    errors.push({ path: 'quantityTiers', message: '至少保留一档数量折扣' });
  }
  rules.quantityTiers.forEach((tier, index) => {
    const base = `quantityTiers[${index}]`;
    if (!Number.isInteger(tier.minQuantity) || tier.minQuantity < 2) {
      errors.push({ path: `${base}.minQuantity`, message: '起始数量至少为 2' });
    }
    if (!Number.isInteger(tier.discountPct) || tier.discountPct < 0 || tier.discountPct > 60) {
      errors.push({ path: `${base}.discountPct`, message: '数量折扣需在 0–60% 之间' });
    }
    if (index > 0 && tier.minQuantity <= rules.quantityTiers[index - 1].minQuantity) {
      errors.push({ path: `${base}.minQuantity`, message: '起始数量必须大于上一档' });
    }
  });

  if (!Number.isInteger(rules.freeRent.everyMonths) || rules.freeRent.everyMonths < 1 || rules.freeRent.everyMonths > 36) {
    errors.push({ path: 'freeRent.everyMonths', message: '每满月数需在 1–36 之间' });
  }
  if (!Number.isInteger(rules.freeRent.giftDays) || rules.freeRent.giftDays < 1 || rules.freeRent.giftDays > 365) {
    errors.push({ path: 'freeRent.giftDays', message: '赠送天数需在 1–365 之间' });
  }
  if (!Number.isInteger(rules.freeRent.capDays) || rules.freeRent.capDays > 365) {
    errors.push({ path: 'freeRent.capDays', message: '封顶天数不能超过 365 天' });
  } else if (rules.freeRent.capDays < rules.freeRent.giftDays) {
    errors.push({ path: 'freeRent.capDays', message: '封顶天数不能小于赠送天数' });
  }

  if (!Number.isInteger(rules.depositMonths) || rules.depositMonths < 0 || rules.depositMonths > 6) {
    errors.push({ path: 'depositMonths', message: '押金月数需在 0–6 之间' });
  }

  return errors;
}

export interface CreateDraftInput {
  copyFromVersionId: string | null;
  effectiveDate: string;
  createdBy: string;
}

/**
 * 内存版价格规则接口。README 记录了它对应的真实接口契约；
 * 对接后端时只需把 src/api/client.ts 换成 fetch 实现，页面代码不用改。
 */
export class MockPriceRuleApi {
  private versions: PriceRuleVersion[] = [];

  private lastSubmitted: PriceRuleSet | null = null;

  constructor() {
    this.reset();
  }

  reset(): void {
    this.versions = seedVersions();
    this.lastSubmitted = null;
  }

  async listVersions(): Promise<PriceRuleVersion[]> {
    await delay();
    return clone(this.versions);
  }

  async createDraft(input: CreateDraftInput): Promise<PriceRuleVersion> {
    await delay();
    const source = input.copyFromVersionId
      ? this.versions.find((version) => version.id === input.copyFromVersionId)
      : undefined;
    const nextNumber = this.versions.reduce((max, version) => {
      const numeric = Number(version.versionNo.replace('v', ''));
      return Number.isFinite(numeric) ? Math.max(max, numeric) : max;
    }, 0) + 1;
    const created: PriceRuleVersion = {
      id: `ver-${1000 + nextNumber}`,
      versionNo: `v${nextNumber}`,
      status: 'draft',
      effectiveDate: input.effectiveDate,
      publishedBy: null,
      publishedAt: null,
      createdBy: input.createdBy,
      createdAt: timestamp(new Date()),
      copiedFrom: source ? source.versionNo : null,
      rules: source ? clone(source.rules) : clone(seedVersions()[1].rules)
    };
    this.versions = [...this.versions, created];
    return clone(created);
  }

  async publish(versionId: string, rules: PriceRuleSet): Promise<PublishOutcome> {
    await delay();
    const version = this.versions.find((item) => item.id === versionId);
    if (!version) {
      return { ok: false, status: 422, errors: [{ path: 'version', message: '版本不存在或已被删除' }] };
    }
    if (version.status !== 'draft') {
      return { ok: false, status: 422, errors: [{ path: 'version', message: '只有草稿版本可以发布' }] };
    }
    const errors = validateRuleSet(rules);
    if (errors.length > 0) {
      return { ok: false, status: 422, errors };
    }
    const now = new Date();
    this.versions = this.versions.map((item) => {
      if (item.id === versionId) {
        return {
          ...item,
          status: 'active',
          rules: clone(rules),
          publishedBy: '当前登录身份',
          publishedAt: timestamp(now)
        };
      }
      if (item.status === 'active') return { ...item, status: 'archived' };
      return item;
    });
    const published = this.versions.find((item) => item.id === versionId)!;
    this.lastSubmitted = clone(rules);
    return { ok: true, version: clone(published), submitted: clone(rules) };
  }

  async diff(leftId: string, rightId: string): Promise<VersionDiff> {
    await delay();
    const left = this.versions.find((item) => item.id === leftId);
    const right = this.versions.find((item) => item.id === rightId);
    if (!left || !right) {
      throw new Error('diff 需要两个存在的版本');
    }
    const leftCells = flattenRules(left.rules);
    const rightCells = flattenRules(right.rules);
    const leftMap = new Map(leftCells.map((cell) => [cell.path, cell.display]));
    const rightMap = new Map(rightCells.map((cell) => [cell.path, cell.display]));
    const changes: DiffChange[] = [];
    for (const [path, display] of leftMap) {
      const next = rightMap.get(path);
      if (next === undefined) changes.push({ path, leftDisplay: display, rightDisplay: '（该档已移除）' });
      else if (next !== display) changes.push({ path, leftDisplay: display, rightDisplay: next });
    }
    for (const [path, display] of rightMap) {
      if (!leftMap.has(path)) changes.push({ path, leftDisplay: '（新增档位）', rightDisplay: display });
    }
    return {
      left: { id: left.id, versionNo: left.versionNo, status: left.status },
      right: { id: right.id, versionNo: right.versionNo, status: right.status },
      changes
    };
  }

  getLastSubmitted(): PriceRuleSet | null {
    return this.lastSubmitted ? clone(this.lastSubmitted) : null;
  }
}

export const mockApi = new MockPriceRuleApi();
