import { useEffect, useRef, type ReactNode } from 'react';
import { Button } from 'tdesign-react';

export interface ModalProps {
  open: boolean;
  title: string;
  children: ReactNode;
  confirmText: string;
  cancelText?: string;
  confirmLoading?: boolean;
  confirmDisabled?: boolean;
  danger?: boolean;
  width?: number;
  testId?: string;
  onConfirm: () => void;
  onCancel: () => void;
}

/** 弹窗沿用 TDesign 的圆角、阴影与按钮层级，自带 ESC 关闭与初始焦点。 */
export function Modal({
  open,
  title,
  children,
  confirmText,
  cancelText = '取消',
  confirmLoading = false,
  confirmDisabled = false,
  danger = false,
  width = 520,
  testId,
  onConfirm,
  onCancel
}: ModalProps) {
  const panelRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!open) return undefined;
    const timer = setTimeout(() => panelRef.current?.focus(), 0);
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onCancel();
    };
    document.addEventListener('keydown', onKeyDown);
    return () => {
      clearTimeout(timer);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [open, onCancel]);

  if (!open) return null;

  return (
    <div className="pr-modal__overlay">
      <div
        ref={panelRef}
        tabIndex={-1}
        className="pr-modal"
        role="dialog"
        aria-modal="true"
        aria-label={title}
        data-testid={testId}
        style={{ width }}
      >
        <header className="pr-modal__head">
          <h3>{title}</h3>
          <button type="button" className="pr-modal__close" aria-label="关闭" onClick={onCancel}>
            ×
          </button>
        </header>
        <div className="pr-modal__body">{children}</div>
        <footer className="pr-modal__foot">
          <Button theme="default" variant="outline" onClick={onCancel}>
            {cancelText}
          </Button>
          <Button
            theme={danger ? 'danger' : 'primary'}
            loading={confirmLoading}
            disabled={confirmDisabled}
            onClick={onConfirm}
          >
            {confirmText}
          </Button>
        </footer>
      </div>
    </div>
  );
} 