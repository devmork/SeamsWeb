import type { ReactNode } from 'react';
import { Checkbox } from '@/components/ui/checkbox';
import { cn } from '@/lib/utils';

export interface ResponsiveTableColumn<T> {
  /** Stable key for the column (headers may repeat or be ReactNodes). */
  id: string;
  /** Sentence-case heading. Uppercased on desktop, used as the card label on mobile. */
  header: string;
  cell: (row: T, index: number) => ReactNode;
  /** Rendered as the card title on mobile. Defaults to the first column. */
  primary?: boolean;
  /** Keep the heading out of mobile cards when the value speaks for itself. */
  hideLabelOnMobile?: boolean;
  /** Skip this column in mobile cards (desktop table keeps it). */
  mobileHidden?: boolean;
  /** Extra classes for the desktop `<td>`. */
  className?: string;
  /** Extra classes for the desktop `<th>`. */
  headerClassName?: string;
  /** Extra classes for the mobile card `<dd>`. */
  mobileClassName?: string;
}

export interface ResponsiveTableSelection<T> {
  isSelected: (row: T) => boolean;
  onToggle: (row: T) => void;
  getAriaLabel: (row: T) => string;
  disabled?: boolean | ((row: T) => boolean);
  /** Header checkbox that toggles every visible row. */
  toggleAll?: {
    checked: boolean;
    indeterminate?: boolean;
    onToggle: () => void;
    ariaLabel: string;
    disabled?: boolean;
  };
}

export interface ResponsiveTableProps<T> {
  items: T[];
  columns: ResponsiveTableColumn<T>[];
  rowKey: (row: T) => string | number;
  /** Appended as an action column on desktop and an action row on mobile. */
  actions?: (row: T, index: number) => ReactNode;
  /** Optional row selection rendered as a leading checkbox column/area. */
  selection?: ResponsiveTableSelection<T>;
  /**
   * Row click handler. Action and selection clicks do not propagate to it.
   * The handler itself is not keyboard-accessible — if rows are clickable,
   * render a real button/link inside the primary cell.
   */
  onRowClick?: (row: T) => void;
  isRowSelected?: (row: T) => boolean;
  /** Accessible name for the desktop table and the mobile card list. */
  ariaLabel: string;
  /** Desktop-only minimum table width, e.g. "960px". Never applied on mobile. */
  minWidth?: string;
  /** Rendered once below the table/cards. */
  pagination?: ReactNode;
  /** Rendered instead of the table/cards when `items` is empty. */
  emptyState?: ReactNode;
  /**
   * `true` (default) gives the desktop table its own bordered card surface.
   * Pass `false` when the table already lives inside a Card; mobile cards
   * then get surrounding padding so they do not touch the outer card edge.
   */
  framed?: boolean;
}

/**
 * One dataset, two presentations: a compact table on `lg` and up, stacked,
 * labelled cards below that. Mobile cards never scroll sideways and keep
 * every value visible; desktop keeps the dense tabular view.
 *
 * `cell`/`actions` renderers run once per breakpoint, so they must be pure
 * (no DOM ids or other one-off nodes).
 */
export function ResponsiveTable<T>({
  items,
  columns,
  rowKey,
  actions,
  selection,
  onRowClick,
  isRowSelected,
  ariaLabel,
  minWidth,
  pagination,
  emptyState,
  framed = true,
}: ResponsiveTableProps<T>) {
  const primary = columns.find((column) => column.primary) ?? columns[0];
  const detailColumns = columns.filter(
    (column) => column !== primary && !column.mobileHidden,
  );
  const isSelectedRow = (row: T) =>
    selection?.isSelected(row) ?? isRowSelected?.(row) ?? false;
  const selectionDisabled = (row: T) =>
    typeof selection?.disabled === 'function'
      ? selection.disabled(row)
      : selection?.disabled;

  if (items.length === 0 && emptyState) {
    return <>{emptyState}</>;
  }

  const renderSelectionCheckbox = (row: T) => (
    <Checkbox
      checked={selection!.isSelected(row)}
      onCheckedChange={() => selection!.onToggle(row)}
      disabled={selectionDisabled(row)}
      aria-label={selection!.getAriaLabel(row)}
    />
  );

  return (
    <>
      <div
        className={cn(
          'hidden lg:block',
          framed &&
            'overflow-hidden rounded-xl border border-border bg-card shadow-sm',
        )}>
        <div className="overflow-x-auto">
          <table
            aria-label={ariaLabel}
            className="w-full text-left"
            style={minWidth ? { minWidth } : undefined}>
            <thead>
              <tr className="border-b border-border bg-muted/50">
                {selection ? (
                  <th scope="col" className="w-12 px-4 py-3">
                    {selection.toggleAll ? (
                      <Checkbox
                        checked={selection.toggleAll.checked}
                        indeterminate={selection.toggleAll.indeterminate}
                        onCheckedChange={selection.toggleAll.onToggle}
                        disabled={selection.toggleAll.disabled}
                        aria-label={selection.toggleAll.ariaLabel}
                      />
                    ) : (
                      <span className="sr-only">Select</span>
                    )}
                  </th>
                ) : null}
                {columns.map((column) => (
                  <th
                    key={column.id}
                    scope="col"
                    className={cn(
                      'px-4 py-3 text-xs font-semibold tracking-wide text-muted-foreground uppercase',
                      column.headerClassName,
                    )}>
                    {column.header}
                  </th>
                ))}
                {actions ? (
                  <th
                    scope="col"
                    className="px-4 py-3 text-right text-xs font-semibold tracking-wide text-muted-foreground uppercase">
                    Actions
                  </th>
                ) : null}
              </tr>
            </thead>
            <tbody>
              {items.map((row, index) => {
                const selected = isSelectedRow(row);
                return (
                  <tr
                    key={rowKey(row)}
                    onClick={onRowClick ? () => onRowClick(row) : undefined}
                    aria-selected={selected || undefined}
                    className={cn(
                      'border-b border-border transition-colors last:border-0 hover:bg-muted/40',
                      onRowClick && 'cursor-pointer',
                      selected && 'bg-muted/60',
                    )}>
                    {selection ? (
                      <td
                        className="px-4 py-3"
                        onClick={(event) => event.stopPropagation()}>
                        {renderSelectionCheckbox(row)}
                      </td>
                    ) : null}
                    {columns.map((column) => (
                      <td
                        key={column.id}
                        className={cn('px-4 py-3 text-sm', column.className)}>
                        {column.cell(row, index)}
                      </td>
                    ))}
                    {actions ? (
                      <td className="px-4 py-3">
                        <div
                          className="flex items-center justify-end gap-1"
                          onClick={
                            onRowClick
                              ? (event) => event.stopPropagation()
                              : undefined
                          }>
                          {actions(row, index)}
                        </div>
                      </td>
                    ) : null}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      <div className={cn('lg:hidden', !framed && 'p-3')}>
        <ul className="flex flex-col gap-3" aria-label={ariaLabel}>
          {items.map((row, index) => {
            const selected = isSelectedRow(row);
            const rowActions = actions?.(row, index);
            return (
              <li
                key={rowKey(row)}
                onClick={onRowClick ? () => onRowClick(row) : undefined}
                className={cn(
                  'overflow-hidden rounded-xl border border-border bg-card shadow-sm',
                  onRowClick && 'cursor-pointer',
                  selected && 'border-foreground/30 bg-muted/60',
                )}>
                <div className="flex items-center gap-1 border-b border-border px-4 py-3">
                  {selection ? (
                    <span
                      className="-ml-2 flex min-h-11 min-w-11 items-center justify-center"
                      onClick={(event) => event.stopPropagation()}>
                      {renderSelectionCheckbox(row)}
                    </span>
                  ) : null}
                  <div className="min-w-0 flex-1 text-sm font-semibold break-words text-foreground">
                    {primary?.cell(row, index)}
                  </div>
                </div>
                {detailColumns.length > 0 ? (
                  <dl className="divide-y divide-border">
                    {detailColumns.map((column) => (
                      <div
                        key={column.id}
                        className={cn(
                          'px-4 py-2.5',
                          !column.hideLabelOnMobile &&
                            'grid grid-cols-[minmax(5.5rem,35%)_1fr] items-baseline gap-x-4',
                        )}>
                        {column.hideLabelOnMobile ? (
                          <dt className="sr-only">{column.header}</dt>
                        ) : (
                          <dt className="text-xs text-muted-foreground">
                            {column.header}
                          </dt>
                        )}
                        <dd
                          className={cn(
                            'min-w-0 text-sm break-words text-foreground [&_.truncate]:overflow-visible [&_.truncate]:text-clip [&_.truncate]:whitespace-normal',
                            column.mobileClassName,
                          )}>
                          {column.cell(row, index)}
                        </dd>
                      </div>
                    ))}
                  </dl>
                ) : null}
                {rowActions != null ? (
                  <div
                    className="flex flex-wrap items-center gap-2 border-t border-border px-3 py-2 [&>*]:flex-1 [&_button]:min-h-11 [&_button]:min-w-11"
                    onClick={
                      onRowClick
                        ? (event) => event.stopPropagation()
                        : undefined
                    }>
                    {rowActions}
                  </div>
                ) : null}
              </li>
            );
          })}
        </ul>
      </div>

      {pagination ? <div className="mt-3">{pagination}</div> : null}
    </>
  );
}
