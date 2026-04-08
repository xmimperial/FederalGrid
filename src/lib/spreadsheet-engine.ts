export type CellData = {
  value: string;
  formula: string;
  bold?: boolean;
  italic?: boolean;
  color?: string;
  backgroundColor?: string;
  align?: 'left' | 'center' | 'right';
};

export type GridState = Record<string, CellData>;

export type CellPosition = { row: number; col: number };

export type SelectionRange = {
  start: CellPosition;
  end: CellPosition;
};

export const getColumnLabel = (index: number): string => {
  let label = '';
  while (index >= 0) {
    label = String.fromCharCode((index % 26) + 65) + label;
    index = Math.floor(index / 26) - 1;
  }
  return label;
};

export const parseCellReference = (ref: string): { col: string; row: number } | null => {
  const match = ref.match(/^([A-Z]+)(\d+)$/);
  if (!match) return null;
  return { col: match[1], row: parseInt(match[2], 10) };
};

export const isCellInRange = (row: number, col: number, range: SelectionRange | null): boolean => {
  if (!range) return false;
  const minRow = Math.min(range.start.row, range.end.row);
  const maxRow = Math.max(range.start.row, range.end.row);
  const minCol = Math.min(range.start.col, range.end.col);
  const maxCol = Math.max(range.start.col, range.end.col);
  return row >= minRow && row <= maxRow && col >= minCol && col <= maxCol;
};

export const getRangeCells = (startRef: string, endRef: string): string[] => {
  const start = parseCellReference(startRef);
  const end = parseCellReference(endRef);
  if (!start || !end) return [];

  const startColIdx = start.col.split('').reduce((acc, char) => acc * 26 + (char.charCodeAt(0) - 64), 0) - 1;
  const endColIdx = end.col.split('').reduce((acc, char) => acc * 26 + (char.charCodeAt(0) - 64), 0) - 1;
  const startRow = Math.min(start.row, end.row);
  const endRow = Math.max(start.row, end.row);
  const startCol = Math.min(startColIdx, endColIdx);
  const endCol = Math.max(startColIdx, endColIdx);

  const cells = [];
  for (let r = startRow; r <= endRow; r++) {
    for (let c = startCol; c <= endCol; c++) {
      cells.push(`${getColumnLabel(c)}${r}`);
    }
  }
  return cells;
};

export const evaluateFormula = (formula: string, grid: GridState): string => {
  if (!formula.startsWith('=')) return formula;

  const content = formula.substring(1).toUpperCase();

  // Basic SUM function: =SUM(A1:A10)
  const sumMatch = content.match(/^SUM\(([A-Z]+\d+):([A-Z]+\d+)\)$/);
  if (sumMatch) {
    const cells = getRangeCells(sumMatch[1], sumMatch[2]);
    const sum = cells.reduce((acc, cell) => {
      const val = parseFloat(grid[cell]?.value || '0');
      return acc + (isNaN(val) ? 0 : val);
    }, 0);
    return sum.toString();
  }

  // Basic AVG function: =AVG(A1:A10)
  const avgMatch = content.match(/^AVG\(([A-Z]+\d+):([A-Z]+\d+)\)$/);
  if (avgMatch) {
    const cells = getRangeCells(avgMatch[1], avgMatch[2]);
    const sum = cells.reduce((acc, cell) => {
      const val = parseFloat(grid[cell]?.value || '0');
      return acc + (isNaN(val) ? 0 : val);
    }, 0);
    return cells.length > 0 ? (sum / cells.length).toString() : '0';
  }

  // Basic arithmetic with cell references: =A1+B1
  let expression = content;
  const cellRefs = content.match(/[A-Z]+\d+/g) || [];
  
  cellRefs.sort((a, b) => b.length - a.length).forEach(ref => {
    const val = grid[ref]?.value || '0';
    const numericVal = isNaN(parseFloat(val)) ? 0 : parseFloat(val);
    expression = expression.split(ref).join(numericVal.toString());
  });

  try {
    const result = new Function(`return ${expression}`)();
    return result.toString();
  } catch (e) {
    return '#ERROR!';
  }
};