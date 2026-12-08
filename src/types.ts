export type VersionStatus = 'draft' | 'active' | 'archived';

export type Role = 'sys_admin' | 'site_owner' | 'consultant' | 'supervisor';

export type ProductTypeId = 'meeting_room' | 'private_office' | 'open_desk' | 'event_hall';

export type BillingUnit = 'hour' | 'day' | 'month';

export type PaymentCycle = 'monthly' | 'quarterly' | 'semi_annual' | 'annual';

/** 产品单价：四个产品类型固定各一行，金额字段一律以「分」存整数。 */
export interface ProductPrice {
  productType: ProductTypeId;
  billingUnit: BillingUnit;
  monthlyAmountCents: number;
  floorAmountCents: number;
  minLeaseMonths: number;
  maxLeaseMonths: number;
}

/** 租期折扣档：起始月数 + 折扣百分比，可增删行。 */
export interface TermDiscountTier {
  startMonth: number;
  discountPct: number;
}

/** 付款周期调整：允许负数，负数表示加价。 */
export interface PaymentAdjustment {
  cycle: PaymentCycle;
  adjustPct: number;
}

export interface QuantityDiscountTier {
  minQuantity: number;
  discountPct: number;
}

/** 免租规则：每满 N 个月赠 X 天，capDays 为封顶天数。 */
export interface FreeRentRule {
  everyMonths: number;
  giftDays: number;
  capDays: number;
}

export interface PriceRuleSet {
  products: ProductPrice[];
  termTiers: TermDiscountTier[];
  paymentAdjustments: PaymentAdjustment[];
  quantityTiers: QuantityDiscountTier[];
  freeRent: FreeRentRule;
  depositMonths: number;
}

export interface PriceRuleVersion {
  id: string;
  versionNo: string;
  status: VersionStatus;
  /** yyyy-MM-dd */
  effectiveDate: string;
  publishedBy: string | null;
  /** yyyy-MM-dd HH:mm */
  publishedAt: string | null;
  createdBy: string;
  /** yyyy-MM-dd HH:mm */
  createdAt: string;
  copiedFrom: string | null;
  rules: PriceRuleSet;
}

/** 服务端 422 的单条错误：path 指向表格单元格，message 直接给业务用户看。 */
export interface ValidationError {
  path: string;
  message: string;
}

export type PublishOutcome =
  | { ok: true; version: PriceRuleVersion; submitted: PriceRuleSet }
  | { ok: false; status: 422; errors: ValidationError[] };

export interface DiffChange {
  path: string;
  leftDisplay: string;
  rightDisplay: string;
}

export interface VersionDiff {
  left: { id: string; versionNo: string; status: VersionStatus };
  right: { id: string; versionNo: string; status: VersionStatus };
  changes: DiffChange[];
}
