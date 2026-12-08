import { useCallback, useEffect, useMemo, useState } from 'react';
import { Button, Tag } from 'tdesign-react';
import { api } from '../api/client';
import { ROLE_LABELS, ROLE_ORDER, STATUS_LABELS, STATUS_THEME } from '../constants';
import { ErrorBanner } from '../components/ErrorBanner';
import { Modal } from '../components/Modal';
import { NewDraftDialog } from '../components/NewDraftDialog';
import { RuleGroups } from '../components/RuleGroups';
import { Segmented } from '../components/Segmented';
import { VersionCompare } from '../components/VersionCompare';
import { VersionList } from '../components/VersionList';
import type { PriceRuleSet, PriceRuleVersion, Role, ValidationError } from '../types';
import { groupErrorsByPath } from '../utils/errorPath';
import { flattenForm } from '../utils/flatten';
import { canCreateDraft, isReadOnly, visibleVersions } from '../utils/permissions';
import { buildPayload, formFromRules, type FreeRentForm, type ProductRow, type QuantityTierRow, type RuleForm, type TermTierRow } from '../utils/publish';

type Notice = { kind: 'info' | 'success' | 'warn' | 'error'; text: string };

function cloneForm(form: RuleForm): RuleForm {
  return JSON.parse(JSON.stringify(form)) as RuleForm;
}

export function PriceRulesPage() {
  const [role, setRole] = useState<Role>('sys_admin');
  const [versions, setVersions] = useState<PriceRuleVersion[]>([]);
  const [selectedId, setSelectedId] = useState('');
  const [form, setForm] = useState<RuleForm | null>(null);
  const [errors, setErrors] = useState<ValidationError[]>([]);
  const [notice, setNotice] = useState<Notice | null>(null);
  const [mode, setMode] = useState<'edit' | 'compare'>('edit');
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [draftOpen, setDraftOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [lastSubmitted, setLastSubmitted] = useState<PriceRuleSet | null>(null);

  const loadVersions = useCallback(
    async (preferredId?: string) => {
      const list = await api.listVersions();
      const allowed = visibleVersions(role, list);
      setVersions(list);
      setSelectedId((current) => {
        const wanted = preferredId ?? current;
        if (wanted && allowed.some((version) => version.id === wanted)) return wanted;
        return allowed.find((version) => version.status === 'active')?.id ?? allowed[0]?.id ?? '';
      });
    },
    [role]
  );

  useEffect(() => {
    void loadVersions();
  }, [loadVersions]);

  const selected = useMemo(
    () => versions.find((version) => version.id === selectedId) ?? null,
    [versions, selectedId]
  );

  useEffect(() => {
    if (!selected) {
      setForm(null);
      setErrors([]);
      return;
    }
    setForm(formFromRules(selected.rules));
    setErrors([]);
    // 只在版本切换时重置表单，接口轮询或发布后的列表刷新不覆盖正在编辑的草稿。
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selected?.id]);

  const readOnly = isReadOnly(role, selected);
  const editable = !readOnly && form !== null;
  const errorsByPath = useMemo(() => groupErrorsByPath(errors), [errors]);
  const formCells = useMemo(() => (form ? flattenForm(form) : []), [form]);

  const nextVersionNo = useMemo(() => {
    const max = versions.reduce((current, version) => {
      const numeric = Number(version.versionNo.replace('v', ''));
      return Number.isFinite(numeric) ? Math.max(current, numeric) : current;
    }, 0);
    return `v${max + 1}`;
  }, [versions]);

  const mutateForm = (mutator: (draft: RuleForm) => void) => {
    setForm((previous) => {
      if (!previous) return previous;
      const next = cloneForm(previous);
      mutator(next);
      return next;
    });
  };

  const updateProduct = (index: number, patch: Partial<ProductRow>) =>
    mutateForm((draft) => {
      draft.products = draft.products.map((row, rowIndex) => (rowIndex === index ? { ...row, ...patch } : row));
    });

  const updateTermTier = (index: number, patch: Partial<TermTierRow>) =>
    mutateForm((draft) => {
      draft.termTiers = draft.termTiers.map((row, rowIndex) => (rowIndex === index ? { ...row, ...patch } : row));
    });

  const addTermTier = () =>
    mutateForm((draft) => {
      const last = draft.termTiers[draft.termTiers.length - 1];
      const nextStart = last ? Number(last.startMonth) + 12 : 3;
      draft.termTiers = [...draft.termTiers, { startMonth: String(nextStart), discountPct: '5' }];
    });

  const removeTermTier = (index: number) =>
    mutateForm((draft) => {
      draft.termTiers = draft.termTiers.filter((_, rowIndex) => rowIndex !== index);
    });

  const updatePayment = (index: number, value: string) =>
    mutateForm((draft) => {
      draft.paymentAdjustments = draft.paymentAdjustments.map((row, rowIndex) =>
        rowIndex === index ? { ...row, adjustPct: value } : row
      );
    });

  const updateQuantityTier = (index: number, patch: Partial<QuantityTierRow>) =>
    mutateForm((draft) => {
      draft.quantityTiers = draft.quantityTiers.map((row, rowIndex) => (rowIndex === index ? { ...row, ...patch } : row));
    });

  const addQuantityTier = () =>
    mutateForm((draft) => {
      const last = draft.quantityTiers[draft.quantityTiers.length - 1];
      const nextQuantity = last ? Number(last.minQuantity) + 5 : 2;
      draft.quantityTiers = [...draft.quantityTiers, { minQuantity: String(nextQuantity), discountPct: '5' }];
    });

  const removeQuantityTier = (index: number) =>
    mutateForm((draft) => {
      draft.quantityTiers = draft.quantityTiers.filter((_, rowIndex) => rowIndex !== index);
    });

  const updateFreeRent = (patch: Partial<FreeRentForm>) =>
    mutateForm((draft) => {
      draft.freeRent = { ...draft.freeRent, ...patch };
    });

  const updateDeposit = (value: string) =>
    mutateForm((draft) => {
      draft.depositMonths = value;
    });

  const focusFirstError = () => {
    const node = document.querySelector('[data-error="true"]');
    if (node && typeof (node as HTMLElement).scrollIntoView === 'function') {
      (node as HTMLElement).scrollIntoView({ block: 'center' });
    }
  };

  const openConfirm = () => {
    if (!editable) return;
    setNotice(null);
    setConfirmOpen(true);
  };

  const confirmPublish = async () => {
    if (!form || !selected) return;
    const built = buildPayload(form);
    if (built.errors.length > 0 || !built.payload) {
      setErrors(built.errors);
      setConfirmOpen(false);
      setNotice({ kind: 'warn', text: '本地格式校验未通过，已标出需要修改的单元格' });
      setTimeout(focusFirstError, 0);
      return;
    }
    setSubmitting(true);
    try {
      const outcome = await api.publish(selected.id, built.payload);
      setConfirmOpen(false);
      if (!outcome.ok) {
        setErrors(outcome.errors);
        setNotice({ kind: 'error', text: `接口返回 422，共 ${outcome.errors.length} 处校验错误` });
        setTimeout(focusFirstError, 0);
        return;
      }
      setErrors([]);
      setLastSubmitted(outcome.submitted);
      setNotice({
        kind: 'success',
        text: `已发布 ${outcome.version.versionNo}，生效日期 ${outcome.version.effectiveDate}`
      });
      await loadVersions(outcome.version.id);
      setForm(formFromRules(outcome.version.rules));
    } catch {
      setConfirmOpen(false);
      setNotice({ kind: 'error', text: '发布请求失败，请稍后重试' });
    } finally {
      setSubmitting(false);
    }
  };

  const createDraft = async (copyFromVersionId: string | null, effectiveDate: string) => {
    const created = await api.createDraft({
      copyFromVersionId,
      effectiveDate,
      createdBy: ROLE_LABELS[role]
    });
    await loadVersions(created.id);
    setForm(formFromRules(created.rules));
    setErrors([]);
    setDraftOpen(false);
    setNotice({
      kind: 'info',
      text: `已新建草稿 ${created.versionNo}（${created.copiedFrom ? `复制自 ${created.copiedFrom}` : '空白模板'}），生效日期 ${created.effectiveDate}`
    });
  };

  return (
    <div className="pr-page">
      <header className="pr-header">
        <div className="pr-header__main">
          <p className="pr-breadcrumb">业务员工作台 / 设置 / 价格规则</p>
          <h1>价格规则表</h1>
          <p className="pr-subtitle">/sales/settings/price-rules · 版本化维护产品单价、折扣、付款与免租规则</p>
        </div>
        <div className="pr-header__identity">
          <span className="pr-header__label">当前身份（演示切换）</span>
          <Segmented
            ariaLabel="切换登录身份"
            testId="role-picker"
            options={ROLE_ORDER.map((item) => ({ value: item, label: ROLE_LABELS[item] }))}
            value={role}
            onChange={setRole}
          />
        </div>
      </header>

      {notice ? (
        <div className={`pr-banner pr-banner--${notice.kind}`} data-testid="notice-banner">
          {notice.text}
        </div>
      ) : null}

      <div className="pr-body">
        <VersionList
          versions={visibleVersions(role, versions)}
          selectedId={selectedId}
          canCreate={canCreateDraft(role)}
          onSelect={(id) => {
            setMode('edit');
            setSelectedId(id);
          }}
          onCreate={() => setDraftOpen(true)}
        />

        <main className="pr-main">
          {selected && form ? (
            mode === 'compare' ? (
              <VersionCompare
                versions={visibleVersions(role, versions)}
                initialRightId={selected.id}
                onBack={() => setMode('edit')}
              />
            ) : (
              <>
                <section className="pr-toolbar">
                  <div className="pr-toolbar__info">
                    <h2 data-testid="current-version">
                      {selected.versionNo}
                      <Tag size="small" theme={STATUS_THEME[selected.status]} variant="light">
                        {STATUS_LABELS[selected.status]}
                      </Tag>
                    </h2>
                    <p>
                      生效日期 {selected.effectiveDate} · 发布人 {selected.publishedBy ?? '—'} · 发布时间{' '}
                      {selected.publishedAt ?? '—'}
                      {selected.copiedFrom ? ` · 复制自 ${selected.copiedFrom}` : ''}
                    </p>
                  </div>
                  <div className="pr-toolbar__actions">
                    <Button
                      size="small"
                      variant="outline"
                      onClick={() => setMode('compare')}
                      data-testid="open-compare"
                    >
                      版本对比
                    </Button>
                    <Button
                      size="small"
                      theme="primary"
                      disabled={readOnly || submitting}
                      onClick={openConfirm}
                      data-testid="publish-button"
                    >
                      发布
                    </Button>
                  </div>
                </section>

                {readOnly ? (
                  <div className="pr-banner pr-banner--readonly" data-testid="readonly-banner">
                    该版本已发布（{STATUS_LABELS[selected.status]}），整页只读；如需调整请新建草稿。
                  </div>
                ) : null}

                <ErrorBanner errors={errors} cells={formCells} />

                <RuleGroups
                  form={form}
                  errors={errorsByPath}
                  disabled={!editable}
                  onProductChange={updateProduct}
                  onTermTierChange={updateTermTier}
                  onTermTierAdd={addTermTier}
                  onTermTierRemove={removeTermTier}
                  onPaymentChange={updatePayment}
                  onQuantityTierChange={updateQuantityTier}
                  onQuantityTierAdd={addQuantityTier}
                  onQuantityTierRemove={removeQuantityTier}
                  onFreeRentChange={updateFreeRent}
                  onDepositChange={updateDeposit}
                />

                {lastSubmitted ? (
                  <section className="pr-card" data-testid="payload-panel">
                    <header className="pr-card__head">
                      <div>
                        <h3>最近一次发布提交的载荷</h3>
                        <p className="pr-card__desc">金额字段为整数分，用于核对「元 → 分」的转换结果。</p>
                      </div>
                    </header>
                    <pre className="pr-payload" data-testid="payload-json">
                      {JSON.stringify(lastSubmitted, null, 2)}
                    </pre>
                  </section>
                ) : null}
              </>
            )
          ) : (
            <p className="pr-empty">正在加载版本…</p>
          )}
        </main>
      </div>

      <Modal
        open={confirmOpen}
        title="确认发布价格规则"
        testId="publish-confirm"
        confirmText="确认发布"
        confirmLoading={submitting}
        onConfirm={() => {
          void confirmPublish();
        }}
        onCancel={() => setConfirmOpen(false)}
      >
        {selected ? (
          <div className="pr-confirm">
            <p>
              即将发布 <strong>{selected.versionNo}</strong>，生效日期 <strong>{selected.effectiveDate}</strong>。
            </p>
            <ul>
              <li>发布后本版本整页只读，不能再直接编辑；</li>
              <li>当前生效中的版本会被自动归档；</li>
              <li>接口会重新校验全部六个分组，校验失败会定位到具体单元格。</li>
            </ul>
          </div>
        ) : null}
      </Modal>

      <NewDraftDialog
        open={draftOpen}
        versions={versions}
        nextVersionNo={nextVersionNo}
        onCancel={() => setDraftOpen(false)}
        onCreate={createDraft}
      />
    </div>
  );
}
