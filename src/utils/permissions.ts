import type { PriceRuleVersion, Role } from '../types';

/** 会所负责人与 sys_admin 可新建草稿；招商顾问与主管只能查看当前生效版本。 */
export function canCreateDraft(role: Role): boolean {
  return role === 'sys_admin' || role === 'site_owner';
}

/** 只有可建草稿的身份，且版本本身是草稿时，表单才可编辑。 */
export function canEditVersion(role: Role, version: Pick<PriceRuleVersion, 'status'> | null): boolean {
  if (!version) return false;
  return canCreateDraft(role) && version.status === 'draft';
}

/** 已发布（生效中 / 已归档）版本整页只读。 */
export function isReadOnly(role: Role, version: Pick<PriceRuleVersion, 'status'> | null): boolean {
  if (!version) return true;
  return !canEditVersion(role, version);
}

/** 列表可见范围：无编辑权的身份只能看到生效中的版本。 */
export function visibleVersions<T extends Pick<PriceRuleVersion, 'status'>>(role: Role, versions: T[]): T[] {
  if (canCreateDraft(role)) return versions;
  return versions.filter((version) => version.status === 'active');
}
