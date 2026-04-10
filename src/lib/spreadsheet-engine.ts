export type CellFormat = 'number' | 'currency' | 'percent' | 'date' | 'text';
export type CellType = 'text' | 'number' | 'date' | 'checkbox' | 'dropdown';

export type ValidationRule = {
  type: 'none' | 'number' | 'text' | 'date';
  min?: number;
  max?: number;
  pattern?: string;
  allowEmpty?: boolean;
};

export type ConditionalRule = {
  operator: 'gt' | 'lt' | 'eq' | 'contains';
  value: string;
  style: {
    color?: string;
    backgroundColor?: string;
    bold?: boolean;
  };
};

export type ChartType = 'bar' | 'line' | 'pie' | 'area' | 'scatter';

export type ChartConfig = {
  id: string;
  type: ChartType;
  range: string; // e.g., "A1:B10"
  title: string;
  data: any[]; // Computed data for Recharts
};

export type CellData = {
  value: string;
  formula: string;
  type?: CellType;
  options?: string[]; // For dropdown types
  bold?: boolean;
  italic?: boolean;
  wrapText?: boolean;
  color?: string;
  backgroundColor?: string;
  align?: 'left' | 'center' | 'right';
  format?: CellFormat;
  precision?: number;
  rowSpan?: number;
  colSpan?: number;
  mergedInto?: string;
  note?: string;
  validation?: ValidationRule;
  conditionalRules?: ConditionalRule[];
  locked?: boolean;
};

export type GridState = Record<string, CellData>;
export type SheetData = {
  grid: GridState;
  charts?: ChartConfig[];
  rowHeights?: Record<number, number>;
  colWidths?: Record<number, number>;
};
export type WorkbookState = Record<string, SheetData>;

export type CellPosition = { row: number; col: number };

export type SelectionRange = {
  start: CellPosition;
  end: CellPosition;
};

export const ERROR_MESSAGES = {
  DIV_ZERO: '#DIV/0!',
  REF: '#REF!',
  NAME: '#NAME?',
  CIRCULAR: '#CIRCULAR!',
  ERROR: '#ERROR!',
};

export const SUPPORTED_FUNCTIONS = ['SUM', 'AVG', 'MIN', 'MAX', 'COUNT', 'ROUND', 'IF'];

export const DEFAULT_COL_WIDTH = 100;
export const DEFAULT_ROW_HEIGHT = 28;

export const getColumnLabel = (index: number): string => {
  let label = '';
  while (index >= 0) {
    label = String.fromCharCode((index % 26) + 65) + label;
    index = Math.floor(index / 26) - 1;
  }
  return label;
};

export const getColumnIndex = (label: string): number => {
  return label.split('').reduce((acc, char) => acc * 26 + (char.charCodeAt(0) - 64), 0) - 1;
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

  const startColIdx = getColumnIndex(start.col);
  const endColIdx = getColumnIndex(end.col);
  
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

export const shiftFormulaReferences = (
  formula: string,
  type: 'row' | 'col',
  thresholdIndex: number,
  amount: number
): string => {
  if (!formula.startsWith('=')) return formula;

  return formula.replace(/([A-Z]+)(\d+)/g, (match, colLabel, rowLabel) => {
    let row = parseInt(rowLabel, 10);
    let col = getColumnIndex(colLabel);

    if (type === 'row' && row > thresholdIndex) {
      const newRow = row + amount;
      return newRow > 0 ? `${colLabel}${newRow}` : ERROR_MESSAGES.REF;
    }

    if (type === 'col' && col >= thresholdIndex) {
      const newCol = col + amount;
      return newCol >= 0 ? `${getColumnLabel(newCol)}${rowLabel}` : ERROR_MESSAGES.REF;
    }

    return match;
  });
};

export const validateValue = (value: string, rule?: ValidationRule): boolean => {
  if (!rule || rule.type === 'none') return true;
  if (!value && rule.allowEmpty) return true;
  if (!value && !rule.allowEmpty) return false;

  switch (rule.type) {
    case 'number':
      const num = parseFloat(value);
      if (isNaN(num)) return false;
      if (rule.min !== undefined && num < rule.min) return false;
      if (rule.max !== undefined && num > rule.max) return false;
      return true;
    case 'text':
      if (rule.pattern) {
        return new RegExp(rule.pattern).test(value);
      }
      return true;
    case 'date':
      return !isNaN(Date.parse(value));
    default:
      return true;
  }
};

export const getConditionalStyle = (data: CellData): React.CSSProperties => {
  if (!data.conditionalRules || data.conditionalRules.length === 0) return {};
  
  const value = data.value;
  const num = parseFloat(value);
  
  let styles: React.CSSProperties = {};

  for (const rule of data.conditionalRules) {
    let match = false;
    const ruleValueNum = parseFloat(rule.value);

    switch (rule.operator) {
      case 'gt': match = !isNaN(num) && num > ruleValueNum; break;
      case 'lt': match = !isNaN(num) && num < ruleValueNum; break;
      case 'eq': match = value === rule.value; break;
      case 'contains': match = value.includes(rule.value); break;
    }

    if (match) {
      if (rule.style.color) styles.color = rule.style.color;
      if (rule.style.backgroundColor) styles.backgroundColor = rule.style.backgroundColor;
      if (rule.style.bold) styles.fontWeight = 'bold';
    }
  }

  return styles;
};

export const formatDisplayValue = (data: CellData): string => {
  const { value, format, type, precision = 2 } = data;
  if (!value || Object.values(ERROR_MESSAGES).includes(value)) return value;
  
  if (type === 'checkbox') return value === 'true' ? '✓' : '';

  const num = parseFloat(value);
  if (isNaN(num)) return value;

  switch (format) {
    case 'currency':
      return new Intl.NumberFormat('en-US', {
        style: 'currency',
        currency: 'USD',
        minimumFractionDigits: precision,
      }).format(num);
    case 'percent':
      return new Intl.NumberFormat('en-US', {
        style: 'percent',
        minimumFractionDigits: precision,
      }).format(num / 100);
    case 'number':
      return num.toFixed(precision);
    case 'date':
      try {
        return new Date(value).toLocaleDateString();
      } catch {
        return value;
      }
    default:
      return value;
  }
};

export const evaluateFormula = (
  formula: string, 
  workbook: WorkbookState,
  activeSheetName: string,
  targetCellId: string, 
  visited: Set<string> = new Set()
): string => {
  if (!formula.startsWith('=')) return formula;
  
  const fullRef = `${activeSheetName}!${targetCellId}`;
  if (visited.has(fullRef)) return ERROR_MESSAGES.CIRCULAR;

  const currentVisited = new Set(visited);
  currentVisited.add(fullRef);

  let expression = formula.substring(1).toUpperCase();

  const getValuesFromRange = (rangeStr: string, sheetName: string): number[] => {
    const parts = rangeStr.split(':');
    if (parts.length !== 2) return [];
    const [start, end] = parts;
    const cells = getRangeCells(start, end);
    const grid = workbook[sheetName]?.grid || {};
    return cells.map(cell => {
      const val = grid[cell]?.value || '0';
      const num = parseFloat(val);
      return isNaN(num) ? 0 : num;
    });
  };

  try {
    expression = expression.replace(/([A-Z0-9_]+!)?(SUM|AVG|MIN|MAX|COUNT)\(([A-Z]+\d+:[A-Z]+\d+)\)/g, (match, sheetPart, func, range) => {
      const sheetName = sheetPart ? sheetPart.replace('!', '') : activeSheetName;
      const values = getValuesFromRange(range, sheetName);
      switch (func) {
        case 'SUM': return values.reduce((a, b) => a + b, 0).toString();
        case 'AVG': return values.length > 0 ? (values.reduce((a, b) => a + b, 0) / values.length).toString() : '0';
        case 'MIN': return values.length > 0 ? Math.min(...values).toString() : '0';
        case 'MAX': return values.length > 0 ? Math.max(...values).toString() : '0';
        case 'COUNT': return values.length.toString();
        default: return '0';
      }
    });

    expression = expression.replace(/ROUND\(([^,]+),([^)]+)\)/g, (match, val, dec) => {
      const v = parseFloat(val.includes('=') ? evaluateFormula(val, workbook, activeSheetName, targetCellId, currentVisited) : val);
      const d = parseInt(dec);
      return (Math.round(v * Math.pow(10, d)) / Math.pow(10, d)).toString();
    });

    expression = expression.replace(/IF\(([^,]+),([^,]+),([^)]+)\)/g, (match, condition, trueVal, falseVal) => {
      const evalCondition = condition.replace(/([A-Z0-9_]+!)?([A-Z]+\d+)/g, (match, sheetPart, ref) => {
        const sheetName = sheetPart ? sheetPart.replace('!', '') : activeSheetName;
        const grid = workbook[sheetName]?.grid || {};
        const val = grid[ref]?.value || '0';
        return isNaN(parseFloat(val)) ? `"${val}"` : val;
      });
      
      try {
        const result = new Function(`return ${evalCondition}`)();
        const output = result ? trueVal : falseVal;
        return output.trim().replace(/^"|"$/g, '');
      } catch {
        return ERROR_MESSAGES.ERROR;
      }
    });

    const cellRefs = expression.match(/([A-Z0-9_]+!)?([A-Z]+\d+)/g) || [];
    cellRefs.sort((a, b) => b.length - a.length).forEach(match => {
      const parts = match.split('!');
      let sheetName = activeSheetName;
      let ref = match;
      
      if (parts.length > 1) {
        sheetName = parts[0];
        ref = parts[1];
      }

      const grid = workbook[sheetName]?.grid || {};
      const cellData = grid[ref];
      let val = '0';
      
      if (cellData) {
        if (cellData.formula && cellData.formula.startsWith('=')) {
          val = evaluateFormula(cellData.formula, workbook, sheetName, ref, currentVisited);
        } else {
          val = cellData.value || '0';
        }
      }

      if (Object.values(ERROR_MESSAGES).includes(val)) {
        throw new Error(val);
      }

      const numericVal = parseFloat(val);
      expression = expression.split(match).join(isNaN(numericVal) ? `0` : numericVal.toString());
    });

    if (expression.includes('/0')) return ERROR_MESSAGES.DIV_ZERO;
    
    if (/[A-Z]/.test(expression)) return ERROR_MESSAGES.NAME;

    const finalResult = new Function(`return ${expression}`)();
    return isFinite(finalResult) ? finalResult.toString() : ERROR_MESSAGES.ERROR;

  } catch (e: any) {
    if (Object.values(ERROR_MESSAGES).includes(e.message)) return e.message;
    return ERROR_MESSAGES.ERROR;
  }
};

export const generateCSV = (grid: GridState, maxRows: number, maxCols: number): string => {
  let lastFilledRow = 0;
  let lastFilledCol = 0;

  Object.keys(grid).forEach(ref => {
    const parsed = parseCellReference(ref);
    if (parsed) {
      const colIdx = getColumnIndex(parsed.col);
      const rowIdx = parsed.row - 1;
      if (grid[ref].value || grid[ref].formula) {
        lastFilledRow = Math.max(lastFilledRow, rowIdx);
        lastFilledCol = Math.max(lastFilledCol, colIdx);
      }
    }
  });

  const lines = [];
  for (let r = 0; r <= lastFilledRow; r++) {
    const row = [];
    for (let c = 0; c <= lastFilledCol; c++) {
      const id = `${getColumnLabel(c)}${r + 1}`;
      let val = grid[id]?.value || '';
      if (val.includes(',') || val.includes('"') || val.includes('\n')) {
        val = `"${val.replace(/"/g, '""')}"`;
      }
      row.push(val);
    }
    lines.push(row.join(','));
  }
  return lines.join('\n');
};

export const parseCSV = (csv: string): GridState => {
  const grid: GridState = {};
  const lines = csv.split(/\r?\n/);
  
  lines.forEach((line, r) => {
    if (!line.trim()) return;
    
    const cells: string[] = [];
    let current = '';
    let inQuotes = false;
    
    for (let i = 0; i < line.length; i++) {
      const char = line[i];
      if (char === '"') {
        if (inQuotes && line[i + 1] === '"') {
          current += '"';
          i++;
        } else {
          inQuotes = !inQuotes;
        }
      } else if (char === ',' && !inQuotes) {
        cells.push(current);
        current = '';
      } else {
        current += char;
      }
    }
    cells.push(current);

    cells.forEach((val, c) => {
      const id = `${getColumnLabel(c)}${r + 1}`;
      if (val) {
        grid[id] = { value: val.trim(), formula: '' };
      }
    });
  });

  return grid;
};

export function sortGridData(
  grid: GridState,
  rows: number,
  cols: number,
  sortByColIdx: number,
  direction: 'asc' | 'desc'
): GridState {
  const rowDataArray = Array.from({ length: rows }, (_, r) => {
    const rowCells: Record<number, CellData> = {};
    for (let c = 0; c < cols; c++) {
      const id = `${getColumnLabel(c)}${r + 1}`;
      if (grid[id]) rowCells[c] = grid[id];
    }
    return rowCells;
  });

  rowDataArray.sort((a, b) => {
    const valA = a[sortByColIdx]?.value || '';
    const valB = b[sortByColIdx]?.value || '';

    const numA = parseFloat(valA);
    const numB = parseFloat(valB);

    let comparison = 0;
    if (!isNaN(numA) && !isNaN(numB)) {
      comparison = numA - numB;
    } else {
      comparison = valA.localeCompare(valB);
    }
    return direction === 'asc' ? comparison : -comparison;
  });

  const nextGrid: GridState = {};
  rowDataArray.forEach((rowCells, newRowIdx) => {
    Object.entries(rowCells).forEach(([colIdx, cellData]) => {
      const newId = `${getColumnLabel(parseInt(colIdx))}${newRowIdx + 1}`;
      nextGrid[newId] = cellData;
    });
  });

  return nextGrid;
}

export function computeChartData(grid: GridState, range: string): any[] {
  const [start, end] = range.split(':');
  if (!start || !end) return [];
  
  const cells = getRangeCells(start, end);
  const startRef = parseCellReference(start);
  const endRef = parseCellReference(end);
  if (!startRef || !endRef) return [];
  
  const startCol = getColumnIndex(startRef.col);
  const endCol = getColumnIndex(endRef.col);
  const startRow = Math.min(startRef.row, endRef.row);
  const endRow = Math.max(startRef.row, endRef.row);

  const data: any[] = [];
  for (let r = startRow; r <= endRow; r++) {
    const rowObj: any = { name: `Row ${r}` };
    for (let c = startCol; c <= endCol; c++) {
      const id = `${getColumnLabel(c)}${r}`;
      const cell = grid[id];
      const val = parseFloat(cell?.value || '0');
      rowObj[getColumnLabel(c)] = isNaN(val) ? 0 : val;
      // If it's a label (first row of selection usually), use its value as row name
      if (r === startRow && c === startCol && isNaN(parseFloat(cell?.value || ''))) {
         rowObj.name = cell?.value || `Row ${r}`;
      }
    }
    data.push(rowObj);
  }
  return data;
}

export function findDataBoundary(
  grid: GridState,
  startRow: number,
  startCol: number,
  direction: 'up' | 'down' | 'left' | 'right',
  maxRows: number,
  maxCols: number
): { row: number; col: number } {
  let r = startRow;
  let c = startCol;
  
  const isFilled = (row: number, col: number) => {
    const id = `${getColumnLabel(col)}${row + 1}`;
    const val = grid[id]?.value || '';
    return val !== '';
  };

  const startFilled = isFilled(r, c);

  const step = () => {
    if (direction === 'up') r--;
    else if (direction === 'down') r++;
    else if (direction === 'left') c--;
    else if (direction === 'right') c++;
  };

  const isValid = () => r >= 0 && r < maxRows && c >= 0 && c < maxCols;

  // Jump to the next transition
  while (isValid()) {
    step();
    if (!isValid()) {
      // Return previous valid step
      if (direction === 'up') r++;
      else if (direction === 'down') r--;
      else if (direction === 'left') c++;
      else if (direction === 'right') c--;
      break;
    }
    
    const currentFilled = isFilled(r, c);
    
    // If we were in data, stop at the last filled cell before an empty one
    if (startFilled && !currentFilled) {
      if (direction === 'up') r++;
      else if (direction === 'down') r--;
      else if (direction === 'left') c++;
      else if (direction === 'right') c--;
      break;
    }
    
    // If we were in empty space, stop at the first filled cell we find
    if (!startFilled && currentFilled) {
      break;
    }
  }

  return { row: Math.max(0, Math.min(maxRows - 1, r)), col: Math.max(0, Math.min(maxCols - 1, c)) };
}
