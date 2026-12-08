import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { mockApi } from '../api/mockServer';
import { PriceRulesPage } from './PriceRulesPage';

async function renderPage() {
  render(<PriceRulesPage />);
  await screen.findByTestId('version-row-v2');
}

async function openDraft(user: ReturnType<typeof userEvent.setup>) {
  await user.click(screen.getByRole('button', { name: 'v3' }));
  await waitFor(() => expect(screen.getByTestId('current-version')).toHaveTextContent('v3'));
}

async function clearAndType(user: ReturnType<typeof userEvent.setup>, label: string, value: string) {
  const input = screen.getByLabelText(label);
  await user.clear(input);
  await user.type(input, value);
  return input;
}

describe('PriceRulesPage 权限与只读', () => {
  beforeEach(() => {
    mockApi.reset();
  });

  it('AC3：已发布版本的所有输入控件为禁用状态', async () => {
    await renderPage();
    await waitFor(() => expect(screen.getByTestId('readonly-banner')).toBeInTheDocument());

    const inputs = screen.getAllByRole('textbox');
    expect(inputs.length).toBeGreaterThanOrEqual(28);
    for (const input of inputs) {
      expect(input).toBeDisabled();
    }

    const unitSelects = screen.getAllByRole('combobox');
    expect(unitSelects).toHaveLength(4);
    for (const select of unitSelects) {
      expect(select).toBeDisabled();
    }
  });

  it('已发布版本的发布按钮禁用，且顶部提示整页只读', async () => {
    await renderPage();
    await waitFor(() => expect(screen.getByTestId('readonly-banner')).toBeInTheDocument());
    expect(screen.getByTestId('publish-button')).toHaveClass('t-is-disabled');
    expect(screen.getByTestId('readonly-banner').textContent).toContain('整页只读');
  });

  it('招商顾问只能看到生效中版本且不能编辑', async () => {
    const user = userEvent.setup();
    await renderPage();
    expect(screen.getByTestId('version-row-v3')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: '招商顾问' }));

    await waitFor(() => expect(screen.queryByTestId('version-row-v3')).not.toBeInTheDocument());
    expect(screen.getByTestId('version-row-v2')).toBeInTheDocument();
    expect(screen.queryByTestId('version-row-v1')).not.toBeInTheDocument();
    expect(screen.getByTestId('readonly-role-hint')).toBeInTheDocument();
    const createButton = within(screen.getByTestId('create-draft-slot')).getByText('新建草稿');
    expect(createButton.closest('.t-button')).toHaveClass('t-is-disabled');
    expect(screen.getByTestId('readonly-banner')).toBeInTheDocument();
  });
});

describe('PriceRulesPage 发布校验', () => {
  beforeEach(() => {
    mockApi.reset();
  });

  it('AC1：接口 422 的每条错误都标记到对应单元格并在顶部汇总数量', async () => {
    const user = userEvent.setup();
    await renderPage();
    await openDraft(user);

    await clearAndType(user, '产品单价-独立办公室-底价', '99999.00');
    await clearAndType(user, '租期折扣档-第 2 档-折扣百分比', '95');
    await clearAndType(user, '免租规则-赠送天数', '100');
    await clearAndType(user, '免租规则-封顶天数', '50');

    await user.click(screen.getByTestId('publish-button'));
    await user.click(await screen.findByRole('button', { name: '确认发布' }));

    const summary = await screen.findByTestId('error-summary');
    expect(summary).toHaveTextContent('共 3 处校验错误');
    expect(screen.getByTestId('error-count')).toHaveTextContent('3');

    const floorCell = screen.getByTestId('cell-products-1-floorAmountCents');
    expect(floorCell).toHaveAttribute('data-error', 'true');
    expect(within(floorCell).getByRole('alert')).toHaveTextContent('底价必须低于标准月单价');

    const discountCell = screen.getByTestId('cell-termTiers-1-discountPct');
    expect(discountCell).toHaveAttribute('data-error', 'true');
    expect(within(discountCell).getByRole('alert')).toHaveTextContent('租期折扣需在 0–90% 之间');

    const capCell = screen.getByTestId('cell-freeRent-capDays');
    expect(capCell).toHaveAttribute('data-error', 'true');
    expect(within(capCell).getByRole('alert')).toHaveTextContent('封顶天数不能小于赠送天数');

    expect(document.querySelectorAll('[data-error="true"]')).toHaveLength(3);
    // 顶部每条错误都能定位到单元格
    expect(within(summary).getByText('产品单价 · 独立办公室 · 底价')).toBeInTheDocument();
    expect(within(summary).getByText('免租规则 · 免租规则 · 封顶天数')).toBeInTheDocument();
  });

  it('本地格式校验不通过时不发请求，直接把单元格标红', async () => {
    const user = userEvent.setup();
    const publishSpy = vi.spyOn(mockApi, 'publish');
    await renderPage();
    await openDraft(user);

    await clearAndType(user, '产品单价-会议室-标准月单价', '12.345');

    await user.click(screen.getByTestId('publish-button'));
    await user.click(await screen.findByRole('button', { name: '确认发布' }));

    const summary = await screen.findByTestId('error-summary');
    expect(summary).toHaveTextContent('共 1 处校验错误');
    expect(screen.getByTestId('cell-products-0-monthlyAmountCents')).toHaveAttribute('data-error', 'true');
    expect(publishSpy).not.toHaveBeenCalled();
  });

  it('AC2：输入 12.34 元时提交给接口的金额是 1234 分', async () => {
    const user = userEvent.setup();
    const publishSpy = vi.spyOn(mockApi, 'publish');
    await renderPage();
    await openDraft(user);

    await clearAndType(user, '产品单价-独立办公室-标准月单价', '12.34');
    await clearAndType(user, '产品单价-独立办公室-底价', '1.00');

    await user.click(screen.getByTestId('publish-button'));
    await user.click(await screen.findByRole('button', { name: '确认发布' }));

    await waitFor(() => expect(publishSpy).toHaveBeenCalledTimes(1));
    const payload = publishSpy.mock.calls[0][1];
    expect(payload.products[1].monthlyAmountCents).toBe(1234);
    expect(typeof payload.products[1].monthlyAmountCents).toBe('number');

    const panel = await screen.findByTestId('payload-json');
    expect(panel.textContent).toContain('"monthlyAmountCents": 1234');
    expect(panel.textContent).toContain('"floorAmountCents": 100');
  });

  it('发布前二次确认：只点发布不提交，确认后才调用接口', async () => {
    const user = userEvent.setup();
    const publishSpy = vi.spyOn(mockApi, 'publish');
    await renderPage();
    await openDraft(user);

    await user.click(screen.getByTestId('publish-button'));
    const dialog = await screen.findByTestId('publish-confirm');
    expect(dialog).toBeInTheDocument();
    expect(publishSpy).not.toHaveBeenCalled();

    await user.click(within(dialog).getByRole('button', { name: '取消' }));
    await waitFor(() => expect(screen.queryByTestId('publish-confirm')).not.toBeInTheDocument());
    expect(publishSpy).not.toHaveBeenCalled();

    await user.click(screen.getByTestId('publish-button'));
    await user.click(await screen.findByRole('button', { name: '确认发布' }));
    await waitFor(() => expect(publishSpy).toHaveBeenCalledTimes(1));
    expect(await screen.findByTestId('notice-banner')).toHaveTextContent('已发布 v3');
  });
});

describe('PriceRulesPage 编辑与对比', () => {
  beforeEach(() => {
    mockApi.reset();
  });

  it('租期折扣档可以增删行', async () => {
    const user = userEvent.setup();
    await renderPage();
    await openDraft(user);

    expect(screen.getAllByTestId(/^term-tier-row-/)).toHaveLength(4);
    const group = screen.getByRole('region', { name: '② 租期折扣档' });
    await user.click(within(group).getByRole('button', { name: '添加档位' }));
    expect(screen.getAllByTestId(/^term-tier-row-/)).toHaveLength(5);
    expect(screen.getByLabelText('租期折扣档-第 5 档-起始月数')).toHaveValue('36');

    await user.click(within(screen.getByTestId('term-tier-row-4')).getByRole('button', { name: '删除' }));
    expect(screen.getAllByTestId(/^term-tier-row-/)).toHaveLength(4);
  });

  it('AC4：版本对比调用 diff 接口，左右两栏高亮变化单元格并显示新旧值', async () => {
    const user = userEvent.setup();
    const diffSpy = vi.spyOn(mockApi, 'diff');
    await renderPage();
    await openDraft(user);

    await user.click(screen.getByTestId('open-compare'));
    await screen.findByTestId('compare-summary');
    await waitFor(() => expect(screen.getByTestId('compare-summary')).toHaveTextContent(/共 \d+ 个单元格有变化/));
    expect(diffSpy).toHaveBeenCalledTimes(1);

    const right = screen.getByTestId('compare-right');
    const changed = right.querySelectorAll('.is-changed');
    expect(changed.length).toBeGreaterThan(0);

    expect(right.textContent).toContain('旧 12800.00 元');
    expect(right.textContent).toContain('新 13800.00 元');

    const left = screen.getByTestId('compare-left');
    expect(left.textContent).toContain('旧 12800.00 元');
    expect(left.textContent).toContain('新 13800.00 元');
  });

  it('会所负责人可从现有版本复制出新草稿并直接编辑', async () => {
    const user = userEvent.setup();
    await renderPage();
    await user.click(screen.getByRole('button', { name: '会所负责人' }));
    await user.click(within(screen.getByTestId('create-draft-slot')).getByText('新建草稿'));

    const dialog = await screen.findByTestId('new-draft-dialog');
    expect(within(dialog).getByTestId('next-version-no')).toHaveTextContent('v4');
    await user.click(within(dialog).getByRole('button', { name: '复制 v2' }));
    await user.click(within(dialog).getByRole('button', { name: '创建草稿' }));

    await waitFor(() => expect(screen.getByTestId('current-version')).toHaveTextContent('v4'));
    expect(screen.getByLabelText('产品单价-独立办公室-标准月单价')).not.toBeDisabled();
  });
});
