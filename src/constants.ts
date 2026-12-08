import type { BillingUnit, PaymentCycle, ProductTypeId, Role, VersionStatus } from './types';

export const ROLE_LABELS: Record<Role, string> = {
  sys_admin: '系统管理员 sys_admin',
  site_owner: '会所负责人',
  consultant: '招商顾问',
  supervisor: '招商主管'
};

export const ROLE_ORDER: Role[] = ['sys_admin', 'site_owner', 'consultant', 'supervisor'];

export const STATUS_LABELS: Record<VersionStatus, string> = {
  draft: '草稿',
  active: '生效中',
  archived: '已归档'
};

export const STATUS_THEME: Record<VersionStatus, 'default' | 'primary' | 'success' | 'warning'> = {
  draft: 'warning',
  active: 'success',
  archived: 'default'
};

export const PRODUCT_LABELS: Record<ProductTypeId, string> = {
  meeting_room: '会议室',
  private_office: '独立办公室',
  open_desk: '开放工位',
  event_hall: '活动厅'
};

export const PRODUCT_ORDER: ProductTypeId[] = ['meeting_room', 'private_office', 'open_desk', 'event_hall'];

export const UNIT_LABELS: Record<BillingUnit, string> = {
  hour: '小时',
  day: '天',
  month: '月'
};

export const CYCLE_LABELS: Record<PaymentCycle, string> = {
  monthly: '月付',
  quarterly: '季付',
  semi_annual: '半年付',
  annual: '年付'
};

export const CYCLE_ORDER: PaymentCycle[] = ['monthly', 'quarterly', 'semi_annual', 'annual'];

export const GROUP_TITLES = {
  products: '产品单价',
  termTiers: '租期折扣档',
  paymentAdjustments: '付款周期调整',
  quantityTiers: '数量折扣档',
  freeRent: '免租规则',
  deposit: '押金'
} as const;
