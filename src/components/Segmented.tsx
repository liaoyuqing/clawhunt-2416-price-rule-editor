export interface SegmentedOption<T extends string> {
  value: T;
  label: string;
}

export interface SegmentedProps<T extends string> {
  options: SegmentedOption<T>[];
  value: T;
  onChange: (value: T) => void;
  ariaLabel: string;
  testId?: string;
  disabled?: boolean;
}

/** 轻量分段控件：用于身份切换、对比版本选择，键盘与读屏都能定位到每个选项。 */
export function Segmented<T extends string>({
  options,
  value,
  onChange,
  ariaLabel,
  testId,
  disabled = false
}: SegmentedProps<T>) {
  return (
    <div className="pr-segmented" role="group" aria-label={ariaLabel} data-testid={testId}>
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          className={`pr-segmented__item${option.value === value ? ' is-active' : ''}`}
          aria-pressed={option.value === value}
          disabled={disabled}
          onClick={() => onChange(option.value)}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}
