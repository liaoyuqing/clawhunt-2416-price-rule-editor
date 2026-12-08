import { CYCLE_LABELS, GROUP_TITLES, PRODUCT_LABELS, UNIT_LABELS } from '../constants';
import type { PriceRuleSet } from '../types';
import { formatCents } from './money';
import type { RuleForm } from './publish';

export type RuleGroupKey = keyof typeof GROUP_TITLES;

export interface FlatCell {
  group: RuleGroupKey;
  groupTitle: string;
  rowLabel: string;
  fieldLabel: string;
  path: string;
  display: string;
}

export function describePath(path: string, cells: FlatCell[]): string {
  const cell = cells.find((item) => item.path === path);
  if (!cell) return `未匹配到表格单元格（${path}）`;
  return `${cell.groupTitle} · ${cell.rowLabel} · ${cell.fieldLabel}`;
}

/** 版本规则 -> 逐单元格的可读清单，对比视图与错误定位共用。 */
export function flattenRules(rules: PriceRuleSet): FlatCell[] {
  const cells: FlatCell[] = [];
  const push = (group: RuleGroupKey, rowLabel: string, fieldLabel: string, path: string, display: string) => {
    cells.push({ group, groupTitle: GROUP_TITLES[group], rowLabel, fieldLabel, path, display });
  };

  rules.products.forEach((product, index) => {
    const base = `products[${index}]`;
    const rowLabel = PRODUCT_LABELS[product.productType];
    push('products', rowLabel, '计价单位', `${base}.billingUnit`, UNIT_LABELS[product.billingUnit]);
    push('products', rowLabel, '标准月单价', `${base}.monthlyAmountCents`, formatCents(product.monthlyAmountCents));
    push('products', rowLabel, '底价', `${base}.floorAmountCents`, formatCents(product.floorAmountCents));
    push('products', rowLabel, '最短租期', `${base}.minLeaseMonths`, `${product.minLeaseMonths} 个月`);
    push('products', rowLabel, '最长租期', `${base}.maxLeaseMonths`, `${product.maxLeaseMonths} 个月`);
  });

  rules.termTiers.forEach((tier, index) => {
    const base = `termTiers[${index}]`;
    const rowLabel = `第 ${index + 1} 档（自 ${tier.startMonth} 个月起）`;
    push('termTiers', rowLabel, '起始月数', `${base}.startMonth`, `${tier.startMonth} 个月`);
    push('termTiers', rowLabel, '折扣百分比', `${base}.discountPct`, `${tier.discountPct}%`);
  });

  rules.paymentAdjustments.forEach((item, index) => {
    push(
      'paymentAdjustments',
      CYCLE_LABELS[item.cycle],
      '调整百分比',
      `paymentAdjustments[${index}].adjustPct`,
      `${item.adjustPct}%`
    );
  });

  rules.quantityTiers.forEach((tier, index) => {
    const base = `quantityTiers[${index}]`;
    const rowLabel = `第 ${index + 1} 档（自 ${tier.minQuantity} 件起）`;
    push('quantityTiers', rowLabel, '起始数量', `${base}.minQuantity`, `${tier.minQuantity} 件`);
    push('quantityTiers', rowLabel, '折扣百分比', `${base}.discountPct`, `${tier.discountPct}%`);
  });

  push('freeRent', '免租规则', '每满月数', 'freeRent.everyMonths', `每满 ${rules.freeRent.everyMonths} 个月`);
  push('freeRent', '免租规则', '赠送天数', 'freeRent.giftDays', `赠 ${rules.freeRent.giftDays} 天`);
  push('freeRent', '免租规则', '封顶天数', 'freeRent.capDays', `封顶 ${rules.freeRent.capDays} 天`);

  push('deposit', '押金', '押金月数', 'depositMonths', `${rules.depositMonths} 个月`);

  return cells;
}

/** 编辑中的表单 -> 逐单元格清单，只用于给 422 路径生成中文定位，展示的是输入框里的原始文本。 */
export function flattenForm(form: RuleForm): FlatCell[] {
  const cells: FlatCell[] = [];
  const push = (group: RuleGroupKey, rowLabel: string, fieldLabel: string, path: string, display: string) => {
    cells.push({ group, groupTitle: GROUP_TITLES[group], rowLabel, fieldLabel, path, display });
  };

  form.products.forEach((row, index) => {
    const base = `products[${index}]`;
    const rowLabel = PRODUCT_LABELS[row.productType];
    push('products', rowLabel, '计价单位', `${base}.billingUnit`, UNIT_LABELS[row.billingUnit]);
    push('products', rowLabel, '标准月单价', `${base}.monthlyAmountCents`, `${row.monthlyYuan} 元`);
    push('products', rowLabel, '底价', `${base}.floorAmountCents`, `${row.floorYuan} 元`);
    push('products', rowLabel, '最短租期', `${base}.minLeaseMonths`, `${row.minLeaseMonths} 个月`);
    push('products', rowLabel, '最长租期', `${base}.maxLeaseMonths`, `${row.maxLeaseMonths} 个月`);
  });

  form.termTiers.forEach((row, index) => {
    const base = `termTiers[${index}]`;
    const rowLabel = `第 ${index + 1} 档`;
    push('termTiers', rowLabel, '起始月数', `${base}.startMonth`, `${row.startMonth} 个月`);
    push('termTiers', rowLabel, '折扣百分比', `${base}.discountPct`, `${row.discountPct}%`);
  });

  form.paymentAdjustments.forEach((row, index) => {
    push('paymentAdjustments', CYCLE_LABELS[row.cycle], '调整百分比', `paymentAdjustments[${index}].adjustPct`, `${row.adjustPct}%`);
  });

  form.quantityTiers.forEach((row, index) => {
    const base = `quantityTiers[${index}]`;
    const rowLabel = `第 ${index + 1} 档`;
    push('quantityTiers', rowLabel, '起始数量', `${base}.minQuantity`, `${row.minQuantity} 件`);
    push('quantityTiers', rowLabel, '折扣百分比', `${base}.discountPct`, `${row.discountPct}%`);
  });

  push('freeRent', '免租规则', '每满月数', 'freeRent.everyMonths', `每满 ${form.freeRent.everyMonths} 个月`);
  push('freeRent', '免租规则', '赠送天数', 'freeRent.giftDays', `赠 ${form.freeRent.giftDays} 天`);
  push('freeRent', '免租规则', '封顶天数', 'freeRent.capDays', `封顶 ${form.freeRent.capDays} 天`);

  push('deposit', '押金', '押金月数', 'depositMonths', `${form.depositMonths} 个月`);

  return cells;
}
