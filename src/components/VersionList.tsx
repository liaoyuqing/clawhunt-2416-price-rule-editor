import { Button, Tag } from 'tdesign-react';
import { STATUS_LABELS, STATUS_THEME } from '../constants';
import type { PriceRuleVersion } from '../types';

export interface VersionListProps {
  versions: PriceRuleVersion[];
  selectedId: string;
  canCreate: boolean;
  onSelect: (id: string) => void;
  onCreate: () => void;
}

export function VersionList({ versions, selectedId, canCreate, onSelect, onCreate }: VersionListProps) {
  return (
    <aside className="pr-sidebar" aria-label="版本列表">
      <div className="pr-sidebar__head">
        <h2>版本列表</h2>
        <span data-testid="create-draft-slot">
          <Button size="small" theme="primary" disabled={!canCreate} onClick={onCreate}>
            新建草稿
          </Button>
        </span>
      </div>
      {!canCreate ? (
        <p className="pr-sidebar__hint" data-testid="readonly-role-hint">
          当前身份只能查看生效中版本，不能新建或编辑草稿。
        </p>
      ) : null}
      <table className="pr-table pr-table--versions">
        <thead>
          <tr>
            <th>版本号</th>
            <th>状态</th>
            <th>生效日期</th>
            <th>发布人</th>
            <th>发布时间</th>
          </tr>
        </thead>
        <tbody>
          {versions.map((version) => {
            const selected = version.id === selectedId;
            return (
              <tr
                key={version.id}
                data-testid={`version-row-${version.versionNo}`}
                data-selected={selected}
                className={`pr-version-row${selected ? ' is-selected' : ''}`}
                onClick={() => onSelect(version.id)}
              >
                <td>
                  <button
                    type="button"
                    className="pr-version-row__no"
                    aria-pressed={selected}
                    onClick={(event) => {
                      event.stopPropagation();
                      onSelect(version.id);
                    }}
                  >
                    {version.versionNo}
                  </button>
                </td>
                <td>
                  <Tag size="small" theme={STATUS_THEME[version.status]} variant="light">
                    {STATUS_LABELS[version.status]}
                  </Tag>
                </td>
                <td>{version.effectiveDate}</td>
                <td>{version.publishedBy ?? '—'}</td>
                <td>{version.publishedAt ?? '—'}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
      {versions.length === 0 ? <p className="pr-empty">当前身份没有可见版本</p> : null}
    </aside>
  );
} 