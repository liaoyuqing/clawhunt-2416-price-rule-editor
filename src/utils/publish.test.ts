import { describe, expect, it } from 'vitest';
import { seedVersions } from '../api/seed';
import { buildPayload, formFromRules } from './publish';

const rules = seedVersions()[1].rules;

describe('buildPayload', () => {
  it('表单里的 12.34 元提交为 1234 分', () => {
    const form = formFromRules(rules);
    form.products[1].monthlyYuan = '12.34';
    const { payload, errors } = buildPayload(form);
    expect(errors).toHaveLength(0);
    expect(payload?.products[1].monthlyAmountCents).toBe(1234);
  });

  it('默认数据原样回填，整数分与表单展示一致', () => {
    const form = formFromRules(rules);
    expect(form.products[1].monthlyYuan).toBe('12800.00');
    const { payload } = buildPayload(form);
    expect(payload?.products[1].monthlyAmountCents).toBe(1280000);
    expect(payload?.paymentAdjustments[3].adjustPct).toBe(-8);
    expect(payload?.freeRent).toEqual({ everyMonths: 12, giftDays: 7, capDays: 15 });
  });

  it('金额格式不合法时给出单元格路径', () => {
    const form = formFromRules(rules);
    form.products[0].monthlyYuan = '12.345';
    form.products[2].floorYuan = '';
    const { payload, errors } = buildPayload(form);
    expect(payload).toBeNull();
    expect(errors.map((error) => error.path)).toEqual([
      'products[0].monthlyAmountCents',
      'products[2].floorAmountCents'
    ]);
  });

  it('租期与免租的整数校验也带路径', () => {
    const form = formFromRules(rules);
    form.termTiers[1].discountPct = '95.5';
    form.freeRent.capDays = 'x';
    const { errors } = buildPayload(form);
    expect(errors.map((error) => error.path).sort()).toEqual(['freeRent.capDays', 'termTiers[1].discountPct']);
  });

  it('允许负数表示加价的付款周期调整可以正常通过', () => {
    const form = formFromRules(rules);
    form.paymentAdjustments[2].adjustPct = '-12';
    const { payload, errors } = buildPayload(form);
    expect(errors).toHaveLength(0);
    expect(payload?.paymentAdjustments[2].adjustPct).toBe(-12);
  });
});
