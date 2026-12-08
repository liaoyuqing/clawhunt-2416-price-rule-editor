import { useEffect, useMemo, useState } from 'react';
import { Button, Tag } from 'tdesign-react';
import { api } from '../api/client';
import { STATUS_LABELS, STATUS_THEME } from '../constants';
import type { PriceRuleVersion, VersionDiff } from '../types';
import { cellTestId } from '../utils/errorPath';
import { flattenRules, type FlatCell, type RuleGroupKey } from '../utils/flatten';
import { Segmented } from './Segmented';

const GROUP_ORDER: RuleGroupKey[] = [
  'products',
  'termTiers',
  'paymentAdjustments',
  'quantityTiers',
  'freeRent',
  'deposit'
];

export interface VersionCompareProps {
  versions: PriceRuleVersion[];
  initialRightId: string;
  onBack: () => void;
}

function groupCells(cells: FlatCell[]): Array<{ group: RuleGroupKey; title: string; rows: FlatCell[] }> {
  return GROUP_ORDER.map((group) => {
    const rows = cells.filter((cell) => cell.group === group);
    return { group, title: rows[0]?.groupTitle ?? group, rows };
  }).filter((section) => section.rows.length > 0);
}

/** 左右两栏版本对比：调用 diff 接口拿变化清单，两栏同时高亮变化单元格并给出旧值/新值。 */
export function VersionCompare({ versions, initialRightId, onBack }: VersionCompareProps) {
  const [leftId, setLeftId] = useState(() => {
    const other = versions.find((version) => version.id !== initialRightId && version.status === 'active')
      ?? versions.find((version) => version.id !== initialRightId);
    return other?.id ?? initialRightId;
  });
  const [rightId, setRightId] = useState(initialRightId);
  const [diff, setDiff] = useState<VersionDiff | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    api
      .diff(leftId, rightId)
      .then((result) => {
        if (!cancelled) {
          setDiff(result);
          setLoading(false);
        }
      })
      .catch(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [leftId, rightId]);

  const leftVersion = versions.find((version) => version.id === leftId) ?? null;
  const rightVersion = versions.find((version) => version.id === rightId) ?? null;

  const leftCells = useMemo(() => (leftVersion ? flattenRules(leftVersion.rules) : []), [leftVersion]);
  const rightCells = useMemo(() => (rightVersion ? flattenRules(rightVersion.rules) : []), [rightVersion]);

  const changed = useMemo(() => new Map((diff?.changes ?? []).map((change) => [change.path, change])), [diff]);
  const leftPaths = useMemo(() => new Set(leftCells.map((cell) => cell.path)), [leftCells]);
  const rightPaths = useMemo(() => new Set(rightCells.map((cell) => cell.path)), [rightCells]);

  const options = versions.map((version) => ({ value: version.id, label: version.versionNo }));

  const renderColumn = (version: PriceRuleVersion, cells: FlatCell[], side: 'left' | 'right') => (
    <section className="pr-compare__col" data-testid={`compare-${side}`} key={side}>
      <header className="pr-compare__colhead">
        <h3>
          {version.versionNo}
          <Tag size="small" theme={STATUS_THEME[version.status]} variant="light">
            {STATUS_LABELS[version.status]}
          </Tag>
        </h3>
        <p>生效日期 {version.effectiveDate}</p>
      </header>
      {groupCells(cells).map((section) => (
        <div className="pr-compare__group" key={section.group}>
          <h4>{section.title}</h4>
          <table className="pr-table pr-table--compare">
            <thead>
              <tr>
                <th scope="col">对象</th>
                <th scope="col">项目</th>
                <th scope="col">值</th>
              </tr>
            </thead>
            <tbody>
              {section.rows.map((cell) => {
                const change = changed.get(cell.path);
                const isAdded = side === 'right' && !leftPaths.has(cell.path);
                const isRemoved = side === 'left' && !rightPaths.has(cell.path);
                const classes = ['pr-compare__cell'];
                if (change || isAdded || isRemoved) classes.push('is-changed');
                return (
                  <tr key={cell.path} data-testid={`compare-${side}-${cellTestId(cell.path).replace('cell-', '')}`}>
                    <td>{cell.rowLabel}</td>
                    <td>{cell.fieldLabel}</td>
                    <td className={classes.join(' ')}>
                      <span className="pr-compare__value">{cell.display}</span>
                      {change ? (
                        <span className="pr-compare__pair">
                          <span className="pr-compare__old">旧 {change.leftDisplay}</span>
                          <span className="pr-compare__arrow" aria-hidden="true">
                            →
                          </span>
                          <span className="pr-compare__new">新 {change.rightDisplay}</span>
                        </span>
                      ) : null}
                      {isAdded ? (
                        <Tag size="small" theme="success" variant="light">
                          新增档位
                        </Tag>
                      ) : null}
                      {isRemoved ? (
                        <Tag size="small" theme="danger" variant="light">
                          已移除
                        </Tag>
                      ) : null}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      ))}
    </section>
  );

  return (
    <section className="pr-compare" aria-label="版本对比">
      <header className="pr-compare__toolbar">
        <Button variant="outline" size="small" onClick={onBack}>
          返回编辑
        </Button>
        <h2>版本对比</h2>
        <div className="pr-compare__pickers">
          <span className="pr-compare__side-label">左侧版本</span>
          <Segmented
            ariaLabel="对比左侧版本"
            testId="compare-left-picker"
            options={options}
            value={leftId}
            onChange={setLeftId}
          />
          <span className="pr-compare__vs">对比</span>
          <span className="pr-compare__side-label">右侧版本</span>
          <Segmented
            ariaLabel="对比右侧版本"
            testId="compare-right-picker"
            options={options}
            value={rightId}
            onChange={setRightId}
          />
        </div>
        <p className="pr-compare__summary" data-testid="compare-summary">
          {loading ? '正在加载 diff…' : `共 ${diff?.changes.length ?? 0} 个单元格有变化`}
        </p>
      </header>
      {leftVersion && rightVersion ? (
        <div className="pr-compare__grid">
          {renderColumn(leftVersion, leftCells, 'left')}
          {renderColumn(rightVersion, rightCells, 'right')}
        </div>
      ) : (
        <p className="pr-empty">请选择两个版本</p>
      )}
    </section>
  );
}
