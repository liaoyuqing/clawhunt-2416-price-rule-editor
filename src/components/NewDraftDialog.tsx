import { useEffect, useState } from 'react';
import { Button } from 'tdesign-react';
import type { PriceRuleVersion } from '../types';
import { Segmented } from './Segmented';

export interface NewDraftDialogProps {
  open: boolean;
  versions: PriceRuleVersion[];
  nextVersionNo: string;
  onCancel: () => void;
  onCreate: (copyFromVersionId: string | null, effectiveDate: string) => Promise<void>;
}

function defaultEffectiveDate(): string {
  const date = new Date();
  date.setDate(date.getDate() + 7);
  const pad = (input: number) => String(input).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

export function NewDraftDialog({ open, versions, nextVersionNo, onCancel, onCreate }: NewDraftDialogProps) {
  const [copyFrom, setCopyFrom] = useState<string>('blank');
  const [effectiveDate, setEffectiveDate] = useState<string>(defaultEffectiveDate);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (open) {
      setCopyFrom('blank');
      setEffectiveDate(defaultEffectiveDate());
      setError('');
      setSubmitting(false);
    }
  }, [open]);

  if (!open) return null;

  const options = [
    { value: 'blank', label: '空白模板' },
    ...versions.map((version) => ({ value: version.id, label: `复制 ${version.versionNo}` }))
  ];

  const submit = async () => {
    if (!effectiveDate) {
      setError('请选择生效日期');
      return;
    }
    setSubmitting(true);
    try {
      await onCreate(copyFrom === 'blank' ? null : copyFrom, effectiveDate);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="pr-modal__overlay">
      <div className="pr-modal" role="dialog" aria-modal="true" aria-label="新建草稿" data-testid="new-draft-dialog" style={{ width: 560 }}>
        <header className="pr-modal__head">
          <h3>新建草稿</h3>
          <button type="button" className="pr-modal__close" aria-label="关闭" onClick={onCancel}>
            ×
          </button>
        </header>
        <div className="pr-modal__body">
          <p className="pr-form__row">
            <span className="pr-form__label">版本号</span>
            <span className="pr-form__value" data-testid="next-version-no">
              {nextVersionNo}（新建后自动生成）
            </span>
          </p>
          <div className="pr-form__row">
            <label className="pr-form__label" htmlFor="draft-effective-date">
              生效日期
            </label>
            <input
              id="draft-effective-date"
              type="date"
              className="pr-native-input"
              value={effectiveDate}
              onChange={(event) => {
                setEffectiveDate(event.target.value);
                setError('');
              }}
            />
          </div>
          <div className="pr-form__row">
            <span className="pr-form__label">复制来源</span>
            <Segmented
              ariaLabel="复制来源"
              testId="copy-from-picker"
              options={options}
              value={copyFrom}
              onChange={setCopyFrom}
            />
          </div>
          <p className="pr-form__hint">复制会把所选版本的六个分组整体带入新草稿，发布后自动把当前生效版本归档。</p>
          {error ? (
            <p className="pr-form__error" role="alert">
              {error}
            </p>
          ) : null}
        </div>
        <footer className="pr-modal__foot">
          <Button theme="default" variant="outline" onClick={onCancel}>
            取消
          </Button>
          <Button theme="primary" loading={submitting} onClick={submit}>
            创建草稿
          </Button>
        </footer>
      </div>
    </div>
  );
}
