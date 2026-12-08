import { describe, expect, it } from 'vitest';
import type { PriceRuleVersion } from '../types';
import { canCreateDraft, canEditVersion, isReadOnly, visibleVersions } from './permissions';

const draft = { status: 'draft' } as Pick<PriceRuleVersion, 'status'>;
const active = { status: 'active' } as Pick<PriceRuleVersion, 'status'>;
const archived = { status: 'archived' } as Pick<PriceRuleVersion, 'status'>;

describe('permissions', () => {
  it('会所负责人与 sys_admin 可以新建草稿', () => {
    expect(canCreateDraft('site_owner')).toBe(true);
    expect(canCreateDraft('sys_admin')).toBe(true);
  });

  it('招商顾问与主管不能新建草稿', () => {
    expect(canCreateDraft('consultant')).toBe(false);
    expect(canCreateDraft('supervisor')).toBe(false);
  });

  it('只有草稿版本对可编辑身份开放', () => {
    expect(canEditVersion('sys_admin', draft)).toBe(true);
    expect(canEditVersion('site_owner', draft)).toBe(true);
    expect(canEditVersion('sys_admin', active)).toBe(false);
    expect(canEditVersion('consultant', draft)).toBe(false);
  });

  it('已发布版本对所有身份都只读', () => {
    expect(isReadOnly('sys_admin', active)).toBe(true);
    expect(isReadOnly('sys_admin', archived)).toBe(true);
    expect(isReadOnly('site_owner', active)).toBe(true);
    expect(isReadOnly('sys_admin', draft)).toBe(false);
  });

  it('招商顾问与主管只看到生效中版本', () => {
    const list = [{ status: 'draft' }, { status: 'active' }, { status: 'archived' }] as Pick<
      PriceRuleVersion,
      'status'
    >[];
    expect(visibleVersions('consultant', list)).toEqual([{ status: 'active' }]);
    expect(visibleVersions('supervisor', list)).toEqual([{ status: 'active' }]);
  });

  it('有编辑权的身份看到全部版本', () => {
    const list = [{ status: 'draft' }, { status: 'active' }] as Pick<PriceRuleVersion, 'status'>[];
    expect(visibleVersions('sys_admin', list)).toHaveLength(2);
  });
});
