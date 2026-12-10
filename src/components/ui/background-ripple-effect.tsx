import { useEffect, useMemo, useRef, useState } from 'react';
import { cn } from '@/lib/utils';

/**
 * Background Ripple Effect — adapted from Aceternity UI
 * (https://ui.aceternity.com/components/background-ripple-effect).
 *
 * A grid of cells that highlight on hover and ripple outward on click.
 * Deviations from upstream, for this app:
 * - Rows/cols are measured from the container when not passed explicitly
 *   (upstream uses a fixed 8×27 grid that doesn't fill arbitrary viewports).
 * - Cell colors come from theme tokens (`--border` / `--muted`) instead of
 *   hard-coded neutral values, so light/dark themes both work.
 * - The grid is `aria-hidden`: it is purely decorative, cells are plain
 *   divs and must never become focusable controls.
 */
export function BackgroundRippleEffect({
  rows: rowsProp,
  cols: colsProp,
  cellSize = 56,
  interactive = true,
  className,
}: {
  rows?: number;
  cols?: number;
  cellSize?: number;
  interactive?: boolean;
  className?: string;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [measured, setMeasured] = useState({ rows: 8, cols: 27 });
  const [clickedCell, setClickedCell] = useState<{
    row: number;
    col: number;
  } | null>(null);
  const [rippleKey, setRippleKey] = useState(0);

  useEffect(() => {
    if (rowsProp !== undefined && colsProp !== undefined) return;
    const el = containerRef.current;
    if (!el) return;
    const compute = () => {
      const rect = el.getBoundingClientRect();
      setMeasured({
        rows: rowsProp ?? Math.max(1, Math.ceil(rect.height / cellSize)),
        cols: colsProp ?? Math.max(1, Math.ceil(rect.width / cellSize)),
      });
    };
    compute();
    const observer = new ResizeObserver(compute);
    observer.observe(el);
    return () => observer.disconnect();
  }, [cellSize, rowsProp, colsProp]);

  const rows = rowsProp ?? measured.rows;
  const cols = colsProp ?? measured.cols;

  return (
    <div
      ref={containerRef}
      aria-hidden="true"
      className="absolute inset-0 h-full w-full overflow-hidden [--cell-border-color:var(--border)] [--cell-fill-color:var(--muted)]"
    >
      <DivGrid
        key={`ripple-${rippleKey}`}
        className={className}
        rows={rows}
        cols={cols}
        cellSize={cellSize}
        borderColor="var(--cell-border-color)"
        fillColor="var(--cell-fill-color)"
        clickedCell={clickedCell}
        onCellClick={(row, col) => {
          setClickedCell({ row, col });
          setRippleKey((k) => k + 1);
        }}
        interactive={interactive}
      />
    </div>
  );
}

type DivGridProps = {
  className?: string;
  rows: number;
  cols: number;
  cellSize: number;
  borderColor: string;
  fillColor: string;
  clickedCell: { row: number; col: number } | null;
  onCellClick?: (row: number, col: number) => void;
  interactive?: boolean;
};

type CellStyle = React.CSSProperties & {
  ['--delay']?: string;
  ['--duration']?: string;
};

function DivGrid({
  className,
  rows,
  cols,
  cellSize,
  borderColor,
  fillColor,
  clickedCell,
  onCellClick,
  interactive = true,
}: DivGridProps) {
  const cells = useMemo(
    () => Array.from({ length: rows * cols }, (_, idx) => idx),
    [rows, cols],
  );

  const gridStyle: React.CSSProperties = {
    display: 'grid',
    gridTemplateColumns: `repeat(${cols}, ${cellSize}px)`,
    gridTemplateRows: `repeat(${rows}, ${cellSize}px)`,
    width: cols * cellSize,
    height: rows * cellSize,
    marginInline: 'auto',
  };

  return (
    <div className={cn('relative', className)} style={gridStyle}>
      {cells.map((idx) => {
        const rowIdx = Math.floor(idx / cols);
        const colIdx = idx % cols;
        const distance = clickedCell
          ? Math.hypot(clickedCell.row - rowIdx, clickedCell.col - colIdx)
          : 0;
        const delay = clickedCell ? Math.max(0, distance * 55) : 0;
        const duration = 200 + distance * 80;

        const style: CellStyle = clickedCell
          ? {
              '--delay': `${delay}ms`,
              '--duration': `${duration}ms`,
            }
          : {};

        return (
          <div
            key={idx}
            className={cn(
              'relative border-[0.5px] opacity-40 transition-opacity duration-150 hover:opacity-80',
              clickedCell && 'animate-cell-ripple [animation-fill-mode:none]',
              !interactive && 'pointer-events-none',
            )}
            style={{
              backgroundColor: fillColor,
              borderColor,
              ...style,
            }}
            onClick={
              interactive ? () => onCellClick?.(rowIdx, colIdx) : undefined
            }
          />
        );
      })}
    </div>
  );
}
