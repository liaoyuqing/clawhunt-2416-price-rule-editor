import type { PriceRuleSet, PriceRuleVersion } from '../types';

function ruleSet(overrides: Partial<PriceRuleSet> = {}): PriceRuleSet {
  return {
    products: [
      {
        productType: 'meeting_room',
        billingUnit: 'hour',
        monthlyAmountCents: 480_000,
        floorAmountCents: 360_000,
        minLeaseMonths: 1,
        maxLeaseMonths: 12
      },
      {
        productType: 'private_office',
        billingUnit: 'month',
        monthlyAmountCents: 1_280_000,
        floorAmountCents: 990_000,
        minLeaseMonths: 3,
        maxLeaseMonths: 36
      },
      {
        productType: 'open_desk',
        billingUnit: 'month',
        monthlyAmountCents: 260_000,
        floorAmountCents: 198_000,
        minLeaseMonths: 1,
        maxLeaseMonths: 24
      },
      {
        productType: 'event_hall',
        billingUnit: 'day',
        monthlyAmountCents: 3_600_000,
        floorAmountCents: 2_400_000,
        minLeaseMonths: 1,
        maxLeaseMonths: 6
      }
    ],
    termTiers: [
      { startMonth: 3, discountPct: 5 },
      { startMonth: 6, discountPct: 8 },
      { startMonth: 12, discountPct: 12 }
    ],
    paymentAdjustments: [
      { cycle: 'monthly', adjustPct: 0 },
      { cycle: 'quarterly', adjustPct: -3 },
      { cycle: 'semi_annual', adjustPct: -5 },
      { cycle: 'annual', adjustPct: -8 }
    ],
    quantityTiers: [
      { minQuantity: 2, discountPct: 3 },
      { minQuantity: 5, discountPct: 5 }
    ],
    freeRent: { everyMonths: 12, giftDays: 7, capDays: 15 },
    depositMonths: 2,
    ...overrides
  };
}

/** 三个虚构版本：v1 已归档、v2 生效中、v3 草稿。全部为演示数据，不含任何真实机构或个人信息。 */
export function seedVersions(): PriceRuleVersion[] {
  return [
    {
      id: 'ver-1001',
      versionNo: 'v1',
      status: 'archived',
      effectiveDate: '2025-11-01',
      publishedBy: '李承澜（会所负责人）',
      publishedAt: '2025-10-24 16:20',
      createdBy: '李承澜（会所负责人）',
      createdAt: '2025-10-20 09:41',
      copiedFrom: null,
      rules: ruleSet({
        products: [
          {
            productType: 'meeting_room',
            billingUnit: 'hour',
            monthlyAmountCents: 420_000,
            floorAmountCents: 320_000,
            minLeaseMonths: 1,
            maxLeaseMonths: 12
          },
          {
            productType: 'private_office',
            billingUnit: 'month',
            monthlyAmountCents: 1_180_000,
            floorAmountCents: 920_000,
            minLeaseMonths: 3,
            maxLeaseMonths: 24
          },
          {
            productType: 'open_desk',
            billingUnit: 'month',
            monthlyAmountCents: 240_000,
            floorAmountCents: 180_000,
            minLeaseMonths: 1,
            maxLeaseMonths: 12
          },
          {
            productType: 'event_hall',
            billingUnit: 'day',
            monthlyAmountCents: 3_200_000,
            floorAmountCents: 2_100_000,
            minLeaseMonths: 1,
            maxLeaseMonths: 6
          }
        ],
        termTiers: [
          { startMonth: 3, discountPct: 4 },
          { startMonth: 6, discountPct: 7 },
          { startMonth: 12, discountPct: 10 }
        ],
        paymentAdjustments: [
          { cycle: 'monthly', adjustPct: 0 },
          { cycle: 'quarterly', adjustPct: -2 },
          { cycle: 'semi_annual', adjustPct: -4 },
          { cycle: 'annual', adjustPct: -6 }
        ],
        quantityTiers: [{ minQuantity: 2, discountPct: 2 }],
        freeRent: { everyMonths: 12, giftDays: 5, capDays: 10 },
        depositMonths: 2
      })
    },
    {
      id: 'ver-1002',
      versionNo: 'v2',
      status: 'active',
      effectiveDate: '2026-10-01',
      publishedBy: '周聿明（会所负责人）',
      publishedAt: '2026-09-26 10:05',
      createdBy: '周聿明（会所负责人）',
      createdAt: '2026-09-22 14:12',
      copiedFrom: 'v1',
      rules: ruleSet()
    },
    {
      id: 'ver-1003',
      versionNo: 'v3',
      status: 'draft',
      effectiveDate: '2026-12-15',
      publishedBy: null,
      publishedAt: null,
      createdBy: '周聿明（会所负责人）',
      createdAt: '2026-12-05 17:32',
      copiedFrom: 'v2',
      rules: ruleSet({
        products: [
          {
            productType: 'meeting_room',
            billingUnit: 'hour',
            monthlyAmountCents: 500_000,
            floorAmountCents: 380_000,
            minLeaseMonths: 1,
            maxLeaseMonths: 12
          },
          {
            productType: 'private_office',
            billingUnit: 'month',
            monthlyAmountCents: 1_380_000,
            floorAmountCents: 1_020_000,
            minLeaseMonths: 3,
            maxLeaseMonths: 36
          },
          {
            productType: 'open_desk',
            billingUnit: 'month',
            monthlyAmountCents: 268_000,
            floorAmountCents: 198_000,
            minLeaseMonths: 1,
            maxLeaseMonths: 24
          },
          {
            productType: 'event_hall',
            billingUnit: 'day',
            monthlyAmountCents: 3_600_000,
            floorAmountCents: 2_400_000,
            minLeaseMonths: 1,
            maxLeaseMonths: 6
          }
        ],
        termTiers: [
          { startMonth: 3, discountPct: 5 },
          { startMonth: 6, discountPct: 8 },
          { startMonth: 12, discountPct: 13 },
          { startMonth: 24, discountPct: 15 }
        ],
        paymentAdjustments: [
          { cycle: 'monthly', adjustPct: 0 },
          { cycle: 'quarterly', adjustPct: -3 },
          { cycle: 'semi_annual', adjustPct: -5 },
          { cycle: 'annual', adjustPct: -10 }
        ],
        quantityTiers: [
          { minQuantity: 2, discountPct: 3 },
          { minQuantity: 5, discountPct: 6 },
          { minQuantity: 10, discountPct: 9 }
        ],
        freeRent: { everyMonths: 12, giftDays: 10, capDays: 20 },
        depositMonths: 3
      })
    }
  ];
}
