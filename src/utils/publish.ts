import type {
  BillingUnit,
  FreeRentRule,
  PaymentAdjustment,
  PaymentCycle,
  PriceRuleSet,
  ProductPrice,
  ProductTypeId,
  QuantityDiscountTier,
  TermDiscountTier,
  ValidationError
} from '../types';
import { centsToInput, parseYuanToCents } from './money';
import { parseIntegerInput } from './numbers';

export type ProductRow = {
  productType: ProductTypeId;
  billingUnit: BillingUnit;
  monthlyYuan: string;
  floorYuan: string;
  minLeaseMonths: string;
  maxLeaseMonths: string;
};

export type TermTierRow = { startMonth: string; discountPct: string };
export type QuantityTierRow = { minQuantity: string; discountPct: string };
export type PaymentRow = { cycle: PaymentCycle; adjustPct: string };
export type FreeRentForm = { everyMonths: string; giftDays: string; capDays: string };

export interface RuleForm {
  products: ProductRow[];
  termTiers: TermTierRow[];
  paymentAdjustments: PaymentRow[];
  quantityTiers: QuantityTierRow[];
  freeRent: FreeRentForm;
  depositMonths: string;
}

export const MONEY_FORMAT_MESSAGE = '金额需为不超过 2 位小数的非负数（元）';
export const INTEGER_RANGE_MESSAGE = '需填写范围内的整数';

export function formFromRules(rules: PriceRuleSet): RuleForm {
  return {
    products: rules.products.map((product) => ({
      productType: product.productType,
      billingUnit: product.billingUnit,
      monthlyYuan: centsToInput(product.monthlyAmountCents),
      floorYuan: centsToInput(product.floorAmountCents),
      minLeaseMonths: String(product.minLeaseMonths),
      maxLeaseMonths: String(product.maxLeaseMonths)
    })),
    termTiers: rules.termTiers.map((tier) => ({
      startMonth: String(tier.startMonth),
      discountPct: String(tier.discountPct)
    })),
    paymentAdjustments: rules.paymentAdjustments.map((item) => ({
      cycle: item.cycle,
      adjustPct: String(item.adjustPct)
    })),
    quantityTiers: rules.quantityTiers.map((tier) => ({
      minQuantity: String(tier.minQuantity),
      discountPct: String(tier.discountPct)
    })),
    freeRent: {
      everyMonths: String(rules.freeRent.everyMonths),
      giftDays: String(rules.freeRent.giftDays),
      capDays: String(rules.freeRent.capDays)
    },
    depositMonths: String(rules.depositMonths)
  };
}

export interface BuildPayloadResult {
  payload: PriceRuleSet | null;
  errors: ValidationError[];
}

/**
 * 表单（用户输入的字符串）-> 接口载荷（整数分）。
 * 这里只做格式校验；底价高于月单价、折扣越界这类业务规则交给接口返回 422。
 */
export function buildPayload(form: RuleForm): BuildPayloadResult {
  const errors: ValidationError[] = [];

  const products: ProductPrice[] = form.products.map((row, index) => {
    const base = `products[${index}]`;
    const monthly = parseYuanToCents(row.monthlyYuan);
    if (monthly === null) errors.push({ path: `${base}.monthlyAmountCents`, message: MONEY_FORMAT_MESSAGE });
    const floor = parseYuanToCents(row.floorYuan);
    if (floor === null) errors.push({ path: `${base}.floorAmountCents`, message: MONEY_FORMAT_MESSAGE });
    const minLease = parseIntegerInput(row.minLeaseMonths, { min: 0, max: 120 });
    if (minLease === null) errors.push({ path: `${base}.minLeaseMonths`, message: INTEGER_RANGE_MESSAGE });
    const maxLease = parseIntegerInput(row.maxLeaseMonths, { min: 0, max: 120 });
    if (maxLease === null) errors.push({ path: `${base}.maxLeaseMonths`, message: INTEGER_RANGE_MESSAGE });
    return {
      productType: row.productType,
      billingUnit: row.billingUnit,
      monthlyAmountCents: monthly ?? 0,
      floorAmountCents: floor ?? 0,
      minLeaseMonths: minLease ?? 0,
      maxLeaseMonths: maxLease ?? 0
    };
  });

  const termTiers: TermDiscountTier[] = form.termTiers.map((row, index) => {
    const base = `termTiers[${index}]`;
    const startMonth = parseIntegerInput(row.startMonth, { min: 1, max: 120 });
    if (startMonth === null) errors.push({ path: `${base}.startMonth`, message: '起始月数需为 1–120 的整数' });
    const discountPct = parseIntegerInput(row.discountPct, { min: 0, max: 100 });
    if (discountPct === null) errors.push({ path: `${base}.discountPct`, message: '折扣百分比需为 0–100 的整数' });
    return { startMonth: startMonth ?? 0, discountPct: discountPct ?? 0 };
  });

  const paymentAdjustments: PaymentAdjustment[] = form.paymentAdjustments.map((row, index) => {
    const adjustPct = parseIntegerInput(row.adjustPct, { min: -100, max: 100 });
    if (adjustPct === null) {
      errors.push({ path: `paymentAdjustments[${index}].adjustPct`, message: '调整百分比需为 -100–100 的整数' });
    }
    const cycle: PaymentCycle = row.cycle;
    return { cycle, adjustPct: adjustPct ?? 0 };
  });

  const quantityTiers: QuantityDiscountTier[] = form.quantityTiers.map((row, index) => {
    const base = `quantityTiers[${index}]`;
    const minQuantity = parseIntegerInput(row.minQuantity, { min: 2, max: 9999 });
    if (minQuantity === null) errors.push({ path: `${base}.minQuantity`, message: '起始数量需为 2–9999 的整数' });
    const discountPct = parseIntegerInput(row.discountPct, { min: 0, max: 100 });
    if (discountPct === null) errors.push({ path: `${base}.discountPct`, message: '折扣百分比需为 0–100 的整数' });
    return { minQuantity: minQuantity ?? 0, discountPct: discountPct ?? 0 };
  });

  const everyMonths = parseIntegerInput(form.freeRent.everyMonths, { min: 1, max: 120 });
  if (everyMonths === null) errors.push({ path: 'freeRent.everyMonths', message: '每满月数需为 1–120 的整数' });
  const giftDays = parseIntegerInput(form.freeRent.giftDays, { min: 0, max: 365 });
  if (giftDays === null) errors.push({ path: 'freeRent.giftDays', message: '赠送天数需为 0–365 的整数' });
  const capDays = parseIntegerInput(form.freeRent.capDays, { min: 0, max: 365 });
  if (capDays === null) errors.push({ path: 'freeRent.capDays', message: '封顶天数需为 0–365 的整数' });

  const depositMonths = parseIntegerInput(form.depositMonths, { min: 0, max: 24 });
  if (depositMonths === null) errors.push({ path: 'depositMonths', message: '押金月数需为 0–24 的整数' });

  if (errors.length > 0) return { payload: null, errors };

  const freeRent: FreeRentRule = {
    everyMonths: everyMonths ?? 0,
    giftDays: giftDays ?? 0,
    capDays: capDays ?? 0
  };

  return {
    payload: {
      products,
      termTiers,
      paymentAdjustments,
      quantityTiers,
      freeRent,
      depositMonths: depositMonths ?? 0
    },
    errors: []
  };
}