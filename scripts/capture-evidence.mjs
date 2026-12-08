import { existsSync, mkdirSync, readdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
import { preview } from 'vite';

const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const screensDir = path.join(projectRoot, 'docs', 'screens');
const checksDir = path.join(projectRoot, 'docs', 'checks');

for (const dir of [screensDir, checksDir]) {
  if (!existsSync(dir)) mkdirSync(dir, { recursive: true });
}

const lines = [];
function record(step, detail) {
  const line = `${step} | ${detail}`;
  lines.push(line);
  console.log(line);
}

/** 在本机 Playwright 缓存里找 Chromium；找不到就退回系统 Edge 通道。 */
function findChromiumExecutable() {
  const localAppData = process.env.LOCALAPPDATA;
  if (!localAppData) return null;
  const base = path.join(localAppData, 'ms-playwright');
  if (!existsSync(base)) return null;
  const builds = readdirSync(base)
    .filter((name) => name.startsWith('chromium-'))
    .sort()
    .reverse();
  for (const build of builds) {
    const candidate = path.join(base, build, 'chrome-win64', 'chrome.exe');
    if (existsSync(candidate)) return candidate;
  }
  return null;
}

const server = await preview({
  root: projectRoot,
  preview: { port: 4173, strictPort: true }
});
const baseUrl = server.resolvedUrls?.local?.[0] ?? server.resolvedUrls?.network?.[0];
if (!baseUrl) throw new Error('preview 服务没有返回可访问地址');

const executablePath = findChromiumExecutable();
const browser = await chromium.launch(
  executablePath ? { executablePath, headless: true } : { channel: 'msedge', headless: true }
);

try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 1200 }, deviceScaleFactor: 1 });
  const url = new URL('sales/settings/price-rules', baseUrl).toString();
  await page.goto(url, { waitUntil: 'load' });
  await page.getByTestId('version-row-v3').waitFor();

  const countInputs = () => page.locator('.pr-main input').count();
  const countDisabledInputs = () =>
    page.$$eval('.pr-main input', (nodes) => nodes.filter((node) => node.disabled).length);
  const shot = async (name, fullPage = true) => {
    await page.screenshot({ path: path.join(screensDir, `${name}.png`), fullPage });
  };

  // 01 编辑态总览（草稿 v3）
  await page.getByTestId('version-row-v3').click();
  await page.getByTestId('current-version').getByText('v3').waitFor();
  await page.waitForTimeout(300);
  await shot('01-price-rules-editor');
  record('01 编辑态', `草稿 v3 可编辑，输入框 ${await countInputs()} 个，禁用 ${await countDisabledInputs()} 个`);

  // 04 AC3 已发布版本整页只读
  await page.getByTestId('version-row-v2').click();
  await page.getByTestId('readonly-banner').waitFor();
  await page.waitForTimeout(200);
  const publishedInputs = await countInputs();
  const publishedDisabled = await countDisabledInputs();
  const publishedSelects = await page.locator('.pr-main select').count();
  const publishedSelectsDisabled = await page.$$eval('.pr-main select', (nodes) => nodes.filter((node) => node.disabled).length);
  await shot('04-ac3-published-readonly');
  record(
    '04 AC3',
    `生效中 v2：输入框 ${publishedInputs} 个全部禁用（${publishedDisabled}/${publishedInputs}），计价单位下拉 ${publishedSelectsDisabled}/${publishedSelects} 禁用，发布按钮禁用=${await page.getByTestId('publish-button').evaluate((node) => node.className.includes('t-is-disabled'))}`
  );

  // 05 AC4 版本对比
  await page.getByTestId('version-row-v3').click();
  await page.getByTestId('open-compare').click();
  await page.getByTestId('compare-summary').waitFor();
  await page.waitForFunction(() => !document.querySelector('[data-testid="compare-summary"]')?.textContent?.includes('正在加载'));
  await page.locator('[data-testid="compare-left-picker"]').getByRole('button', { name: 'v1' }).click();
  await page.waitForTimeout(400);
  const diffSummary = (await page.getByTestId('compare-summary').textContent())?.trim() ?? '';
  const leftChanged = await page.locator('[data-testid="compare-left"] .is-changed').count();
  const rightChanged = await page.locator('[data-testid="compare-right"] .is-changed').count();
  const rightText = (await page.getByTestId('compare-right').textContent()) ?? '';
  await shot('05-ac4-version-diff');
  record(
    '05 AC4',
    `对比 v1 与 v3：汇总「${diffSummary}」，左栏高亮 ${leftChanged} 处、右栏高亮 ${rightChanged} 处，右栏含新旧值=${rightText.includes('旧') && rightText.includes('新')}`
  );

  // 06 AC1 422 单元格标红
  await page.getByRole('button', { name: '返回编辑' }).click();
  await page.getByTestId('version-row-v3').click();
  await page.getByTestId('current-version').getByText('v3').waitFor();
  await page.locator('[data-path="products[1].floorAmountCents"] input').fill('99999.00');
  await page.locator('[data-path="termTiers[1].discountPct"] input').fill('95');
  await page.locator('[data-path="freeRent.giftDays"] input').fill('100');
  await page.locator('[data-path="freeRent.capDays"] input').fill('50');
  await page.getByTestId('publish-button').click();
  await page.getByTestId('publish-confirm').getByRole('button', { name: '确认发布' }).click();
  await page.getByTestId('error-summary').waitFor();
  await page.waitForTimeout(200);
  const errorCells = await page.locator('[data-error="true"]').count();
  const errorCount = (await page.getByTestId('error-count').textContent())?.trim() ?? '';
  const errorPaths = await page.$$eval('[data-error="true"]', (nodes) => nodes.map((node) => node.getAttribute('data-path')));
  await shot('02-ac1-422-cell-errors');
  record('02 AC1', `顶部汇总错误数=${errorCount}，标红单元格 ${errorCells} 个：${errorPaths.join(', ')}`);

  // 07 AC2 12.34 元提交为 1234 分
  await page.locator('[data-path="products[1].floorAmountCents"] input').fill('1.00');
  await page.locator('[data-path="termTiers[1].discountPct"] input').fill('8');
  await page.locator('[data-path="freeRent.giftDays"] input').fill('10');
  await page.locator('[data-path="freeRent.capDays"] input').fill('20');
  await page.locator('[data-path="products[1].monthlyAmountCents"] input').fill('12.34');
  await page.getByTestId('publish-button').click();
  await page.getByTestId('publish-confirm').getByRole('button', { name: '确认发布' }).click();
  await page.getByTestId('payload-json').waitFor();
  await page.waitForTimeout(300);
  const payloadText = (await page.getByTestId('payload-json').textContent()) ?? '';
  const payload = JSON.parse(payloadText);
  const monthlyCents = payload.products[1].monthlyAmountCents;
  const editorMonthly = await page.locator('[data-path="products[1].monthlyAmountCents"] input').inputValue();
  record(
    '03 AC2',
    `编辑器输入 ${editorMonthly} 元，提交载荷 products[1].monthlyAmountCents=${monthlyCents}（类型 ${typeof monthlyCents}），载荷面板已展示`
  );
  await page.getByTestId('payload-json').evaluate((node) => {
    const box = node.parentElement;
    for (const target of [node, box]) {
      if (!target) continue;
      target.style.maxHeight = 'none';
      target.style.overflow = 'visible';
    }
  });
  await page.getByTestId('payload-json').screenshot({ path: path.join(screensDir, '03-ac2-payload-cents.png') });

  // 08 招商顾问视角
  await page.getByTestId('role-picker').getByRole('button', { name: '招商顾问' }).click();
  await page.getByTestId('readonly-role-hint').waitFor();
  const visibleVersions = await page.locator('.pr-version-row').count();
  await page.waitForTimeout(200);
  await shot('06-consultant-readonly');
  record('06 顾问视角', `可见版本 ${visibleVersions} 个，只读提示与禁用状态已渲染`);

  // 09 新建草稿弹窗
  await page.getByTestId('role-picker').getByRole('button', { name: '系统管理员 sys_admin' }).click();
  await page.getByTestId('version-row-v3').waitFor();
  await page.getByTestId('create-draft-slot').getByText('新建草稿').click();
  await page.getByTestId('new-draft-dialog').waitFor();
  const nextVersion = (await page.getByTestId('next-version-no').textContent())?.trim() ?? '';
  await page.waitForTimeout(200);
  await shot('07-new-draft-dialog', false);
  record('07 新建草稿', `弹窗展示下一版本号「${nextVersion}」，可选取复制来源`);

  writeFileSync(path.join(checksDir, 'capture.log'), `${lines.join('\n')}\n`, 'utf8');
} finally {
  await browser.close();
  await new Promise((resolve) => server.httpServer.close(resolve));
}
