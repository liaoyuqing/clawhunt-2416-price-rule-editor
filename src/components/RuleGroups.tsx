import type { ReactNode } from 'react';
import { Button, Input } from 'tdesign-react';
import { CYCLE_LABELS, CYCLE_ORDER, PRODUCT_LABELS, UNIT_LABELS } from '../constants';
import type { BillingUnit } from '../types';
import { cellTestId } from '../utils/errorPath';
import type { FreeRentForm, ProductRow, QuantityTierRow, RuleForm, TermTierRow } from '../utils/publish';

export interface RuleGroupsProps {
  form: RuleForm;
  errors: Record<string, string[]>;
  disabled: boolean;
  onProductChange: (index: number, patch: Partial<ProductRow>) => void;
  onTermTierChange: (index: number, patch: Partial<TermTierRow>) => void;
  onTermTierAdd: () => void;
  onTermTierRemove: (index: number) => void;
  onPaymentChange: (index: number, value: string) => void;
  onQuantityTierChange: (index: number, patch: Partial<QuantityTierRow>) => void;
  onQuantityTierAdd: () => void;
  onQuantityTierRemove: (index: number) => void;
  onFreeRentChange: (patch: Partial<FreeRentForm>) => void;
  onDepositChange: (value: string) => void;
}

interface FieldCellProps {
  path: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  disabled: boolean;
  errors: Record<string, string[]>;
  suffix?: string;
}

/** 单个可编辑单元格：label 提供可读名称，错误时红框 + 红色文案，并把 path 挂到 DOM 便于定位。 */
function FieldCell({ path, label, value, onChange, disabled, errors, suffix }: FieldCellProps) {
  const messages = errors[path] ?? [];
  const hasError = messages.length > 0;
  return (
    <div
      className={`pr-cell${hasError ? ' pr-cell--error' : ''}`}
      data-path={path}
      data-error={hasError}
      data-testid={cellTestId(path)}
    >
      <label className="pr-cell__control">
        <span className="pr-visually-hidden">{label}</span>
        <Input
          size="small"
          value={value}
          disabled={disabled}
          status={hasError ? 'error' : 'default'}
          onChange={(next) => onChange(String(next))}
        />
      </label>
      {suffix ? <span className="pr-cell__suffix">{suffix}</span> : null}
      {hasError ? (
        <p className="pr-cell__error" role="alert">
          {messages.join('；')}
        </p>
      ) : null}
    </div>
  );
}

function GroupCard({
  title,
  description,
  actions,
  children
}: {
  title: string;
  description?: string;
  actions?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section className="pr-card" aria-label={title}>
      <header className="pr-card__head">
        <div>
          <h3>{title}</h3>
          {description ? <p className="pr-card__desc">{description}</p> : null}
        </div>
        {actions ? <div className="pr-card__actions">{actions}</div> : null}
      </header>
      {children}
    </section>
  );
}

export function RuleGroups({
  form,
  errors,
  disabled,
  onProductChange,
  onTermTierChange,
  onTermTierAdd,
  onTermTierRemove,
  onPaymentChange,
  onQuantityTierChange,
  onQuantityTierAdd,
  onQuantityTierRemove,
  onFreeRentChange,
  onDepositChange
}: RuleGroupsProps) {
  return (
    <>
      <GroupCard
        title="① 产品单价"
        description="4 种产品类型固定各一行；金额按元显示并保留 2 位小数，提交时转成整数分。"
      >
        <table className="pr-table">
          <thead>
            <tr>
              <th scope="col">产品类型</th>
              <th scope="col">计价单位</th>
              <th scope="col">标准月单价（元）</th>
              <th scope="col">底价（元）</th>
              <th scope="col">最短租期（月）</th>
              <th scope="col">最长租期（月）</th>
            </tr>
          </thead>
          <tbody>
            {form.products.map((row, index) => {
              const productLabel = PRODUCT_LABELS[row.productType];
              const base = `products[${index}]`;
              return (
                <tr key={row.productType} data-testid={`product-row-${row.productType}`}>
                  <td className="pr-table__name">{productLabel}</td>
                  <td>
                    <select
                      className="pr-native-select"
                      aria-label={`产品单价-${productLabel}-计价单位`}
                      value={row.billingUnit}
                      disabled={disabled}
                      onChange={(event) => onProductChange(index, { billingUnit: event.target.value as BillingUnit })}
                    >
                      {(['hour', 'day', 'month'] as BillingUnit[]).map((unit) => (
                        <option key={unit} value={unit}>
                          {UNIT_LABELS[unit]}
                        </option>
                      ))}
                    </select>
                  </td>
                  <td>
                    <FieldCell
                      path={`${base}.monthlyAmountCents`}
                      label={`产品单价-${productLabel}-标准月单价`}
                      value={row.monthlyYuan}
                      disabled={disabled}
                      errors={errors}
                      suffix="元"
                      onChange={(value) => onProductChange(index, { monthlyYuan: value })}
                    />
                  </td>
                  <td>
                    <FieldCell
                      path={`${base}.floorAmountCents`}
                      label={`产品单价-${productLabel}-底价`}
                      value={row.floorYuan}
                      disabled={disabled}
                      errors={errors}
                      suffix="元"
                      onChange={(value) => onProductChange(index, { floorYuan: value })}
                    />
                  </td>
                  <td>
                    <FieldCell
                      path={`${base}.minLeaseMonths`}
                      label={`产品单价-${productLabel}-最短租期`}
                      value={row.minLeaseMonths}
                      disabled={disabled}
                      errors={errors}
                      onChange={(value) => onProductChange(index, { minLeaseMonths: value })}
                    />
                  </td>
                  <td>
                    <FieldCell
                      path={`${base}.maxLeaseMonths`}
                      label={`产品单价-${productLabel}-最长租期`}
                      value={row.maxLeaseMonths}
                      disabled={disabled}
                      errors={errors}
                      onChange={(value) => onProductChange(index, { maxLeaseMonths: value })}
                    />
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </GroupCard>

      <GroupCard
        title="② 租期折扣档"
        description="按起始月数命中折扣；起始月数需严格递增，可增删行。"
        actions={
          <Button size="small" variant="outline" disabled={disabled} onClick={onTermTierAdd}>
            添加档位
          </Button>
        }
      >
        <table className="pr-table">
          <thead>
            <tr>
              <th scope="col">档位</th>
              <th scope="col">起始月数（月）</th>
              <th scope="col">折扣百分比（%）</th>
              <th scope="col">操作</th>
            </tr>
          </thead>
          <tbody>
            {form.termTiers.map((row, index) => (
              <tr key={`term-${index}`} data-testid={`term-tier-row-${index}`}>
                <td className="pr-table__name">第 {index + 1} 档</td>
                <td>
                  <FieldCell
                    path={`termTiers[${index}].startMonth`}
                    label={`租期折扣档-第 ${index + 1} 档-起始月数`}
                    value={row.startMonth}
                    disabled={disabled}
                    errors={errors}
                    onChange={(value) => onTermTierChange(index, { startMonth: value })}
                  />
                </td>
                <td>
                  <FieldCell
                    path={`termTiers[${index}].discountPct`}
                    label={`租期折扣档-第 ${index + 1} 档-折扣百分比`}
                    value={row.discountPct}
                    disabled={disabled}
                    errors={errors}
                    suffix="%"
                    onChange={(value) => onTermTierChange(index, { discountPct: value })}
                  />
                </td>
                <td>
                  <Button
                    size="small"
                    variant="text"
                    theme="danger"
                    disabled={disabled || form.termTiers.length <= 1}
                    onClick={() => onTermTierRemove(index)}
                  >
                    删除
                  </Button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </GroupCard>

      <GroupCard title="③ 付款周期调整" description="负数表示加价，例如 -5 表示按合同价加收 5%。">
        <table className="pr-table">
          <thead>
            <tr>
              <th scope="col">付款周期</th>
              <th scope="col">调整百分比（%）</th>
            </tr>
          </thead>
          <tbody>
            {CYCLE_ORDER.map((cycle, index) => {
              const row = form.paymentAdjustments[index];
              if (!row) return null;
              return (
                <tr key={cycle} data-testid={`payment-row-${cycle}`}>
                  <td className="pr-table__name">{CYCLE_LABELS[cycle]}</td>
                  <td>
                    <FieldCell
                      path={`paymentAdjustments[${index}].adjustPct`}
                      label={`付款周期调整-${CYCLE_LABELS[cycle]}-调整百分比`}
                      value={row.adjustPct}
                      disabled={disabled}
                      errors={errors}
                      suffix="%"
                      onChange={(value) => onPaymentChange(index, value)}
                    />
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </GroupCard>

      <GroupCard
        title="④ 数量折扣档"
        description="按签约数量命中折扣；起始数量需严格递增，可增删行。"
        actions={
          <Button size="small" variant="outline" disabled={disabled} onClick={onQuantityTierAdd}>
            添加档位
          </Button>
        }
      >
        <table className="pr-table">
          <thead>
            <tr>
              <th scope="col">档位</th>
              <th scope="col">起始数量（件）</th>
              <th scope="col">折扣百分比（%）</th>
              <th scope="col">操作</th>
            </tr>
          </thead>
          <tbody>
            {form.quantityTiers.map((row, index) => (
              <tr key={`quantity-${index}`} data-testid={`quantity-tier-row-${index}`}>
                <td className="pr-table__name">第 {index + 1} 档</td>
                <td>
                  <FieldCell
                    path={`quantityTiers[${index}].minQuantity`}
                    label={`数量折扣档-第 ${index + 1} 档-起始数量`}
                    value={row.minQuantity}
                    disabled={disabled}
                    errors={errors}
                    onChange={(value) => onQuantityTierChange(index, { minQuantity: value })}
                  />
                </td>
                <td>
                  <FieldCell
                    path={`quantityTiers[${index}].discountPct`}
                    label={`数量折扣档-第 ${index + 1} 档-折扣百分比`}
                    value={row.discountPct}
                    disabled={disabled}
                    errors={errors}
                    suffix="%"
                    onChange={(value) => onQuantityTierChange(index, { discountPct: value })}
                  />
                </td>
                <td>
                  <Button
                    size="small"
                    variant="text"
                    theme="danger"
                    disabled={disabled || form.quantityTiers.length <= 1}
                    onClick={() => onQuantityTierRemove(index)}
                  >
                    删除
                  </Button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </GroupCard>

      <div className="pr-card-row">
        <GroupCard title="⑤ 免租规则" description="每满 N 个月赠送 X 天，封顶天数限制单次可赠上限。">
          <table className="pr-table">
            <thead>
              <tr>
                <th scope="col">项目</th>
                <th scope="col">数值</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td className="pr-table__name">每满月数（月）</td>
                <td>
                  <FieldCell
                    path="freeRent.everyMonths"
                    label="免租规则-每满月数"
                    value={form.freeRent.everyMonths}
                    disabled={disabled}
                    errors={errors}
                    suffix="月"
                    onChange={(value) => onFreeRentChange({ everyMonths: value })}
                  />
                </td>
              </tr>
              <tr>
                <td className="pr-table__name">赠送天数（天）</td>
                <td>
                  <FieldCell
                    path="freeRent.giftDays"
                    label="免租规则-赠送天数"
                    value={form.freeRent.giftDays}
                    disabled={disabled}
                    errors={errors}
                    suffix="天"
                    onChange={(value) => onFreeRentChange({ giftDays: value })}
                  />
                </td>
              </tr>
              <tr>
                <td className="pr-table__name">封顶天数（天）</td>
                <td>
                  <FieldCell
                    path="freeRent.capDays"
                    label="免租规则-封顶天数"
                    value={form.freeRent.capDays}
                    disabled={disabled}
                    errors={errors}
                    suffix="天"
                    onChange={(value) => onFreeRentChange({ capDays: value })}
                  />
                </td>
              </tr>
            </tbody>
          </table>
        </GroupCard>

        <GroupCard title="⑥ 押金月数" description="押金按标准月单价的倍数计算，0 表示不收押金。">
          <table className="pr-table">
            <thead>
              <tr>
                <th scope="col">项目</th>
                <th scope="col">数值</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td className="pr-table__name">押金月数（月）</td>
                <td>
                  <FieldCell
                    path="depositMonths"
                    label="押金-押金月数"
                    value={form.depositMonths}
                    disabled={disabled}
                    errors={errors}
                    suffix="月"
                    onChange={onDepositChange}
                  />
                </td>
              </tr>
            </tbody>
          </table>
        </GroupCard>
      </div>
    </>
  );
}
