import { beforeEach, describe, expect, it } from 'vitest';
import { MockPriceRuleApi, validateRuleSet } from './mockServer';
import { seedVersions } from './seed';

describe('MockPriceRuleApi', () => {
  let mock: MockPriceRuleApi;

  beforeEach(() => {
    mock = new MockPriceRuleApi();
  });

  it('种子数据本身通过发布校验', () => {
    for (const version of seedVersions()) {
      expect(validateRuleSet(version.rules)).toEqual([]);
    }
  });

  it('发布草稿后该版本生效，原生效版本被归档', async () => {
    const list = await mock.listVersions();
    const draft = list.find((version) => version.status === 'draft')!;
    const outcome = await mock.publish(draft.id, draft.rules);
    expect(outcome.ok).toBe(true);
    const after = await mock.listVersions();
    expect(after.find((version) => version.id === draft.id)?.status).toBe('active');
    expect(after.filter((version) => version.status === 'active')).toHaveLength(1);
    expect(after.find((version) => version.versionNo === 'v2')?.status).toBe('archived');
  });

  it('业务规则不通过时返回 422 与单元格路径', async () => {
    const list = await mock.listVersions();
    const draft = list.find((version) => version.status === 'draft')!;
    const broken = JSON.parse(JSON.stringify(draft.rules)) as typeof draft.rules;
    broken.products[1].floorAmountCents = broken.products[1].monthlyAmountCents + 100;
    broken.termTiers[1].discountPct = 95;
    broken.freeRent.giftDays = 100;
    broken.freeRent.capDays = 50;
    const outcome = await mock.publish(draft.id, broken);
    expect(outcome.ok).toBe(false);
    if (outcome.ok) return;
    expect(outcome.status).toBe(422);
    expect(outcome.errors.map((error) => error.path)).toEqual([
      'products[1].floorAmountCents',
      'termTiers[1].discountPct',
      'freeRent.capDays'
    ]);
  });

  it('已发布版本不能再发布', async () => {
    const list = await mock.listVersions();
    const active = list.find((version) => version.status === 'active')!;
    const outcome = await mock.publish(active.id, active.rules);
    expect(outcome.ok).toBe(false);
    if (!outcome.ok) expect(outcome.errors[0].path).toBe('version');
  });

  it('从指定版本复制草稿并生成下一个版本号', async () => {
    const list = await mock.listVersions();
    const active = list.find((version) => version.status === 'active')!;
    const created = await mock.createDraft({
      copyFromVersionId: active.id,
      effectiveDate: '2027-01-01',
      createdBy: '测试身份'
    });
    expect(created.versionNo).toBe('v4');
    expect(created.status).toBe('draft');
    expect(created.copiedFrom).toBe('v2');
    expect(created.rules).toEqual(active.rules);
  });

  it('diff 返回两个版本的逐单元格变化，含新增档位', async () => {
    const list = await mock.listVersions();
    const v2 = list.find((version) => version.versionNo === 'v2')!;
    const v3 = list.find((version) => version.versionNo === 'v3')!;
    const diff = await mock.diff(v2.id, v3.id);
    expect(diff.changes.length).toBeGreaterThan(5);
    const monthly = diff.changes.find((change) => change.path === 'products[1].monthlyAmountCents');
    expect(monthly?.leftDisplay).toBe('12800.00 元');
    expect(monthly?.rightDisplay).toBe('13800.00 元');
    const added = diff.changes.find((change) => change.path === 'termTiers[3].startMonth');
    expect(added?.leftDisplay).toBe('（新增档位）');
  });

  it('reset 后回到初始三个版本', async () => {
    const list = await mock.listVersions();
    await mock.publish(list.find((version) => version.status === 'draft')!.id, list.find((version) => version.status === 'draft')!.rules);
    mock.reset();
    const after = await mock.listVersions();
    expect(after).toHaveLength(3);
    expect(after.find((version) => version.versionNo === 'v3')?.status).toBe('draft');
  });
});
