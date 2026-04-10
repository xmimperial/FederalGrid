"use client"

import { useState, useCallback, useMemo } from 'react';
import { 
  WorkbookState, 
  CellData, 
  evaluateFormula, 
  getColumnLabel, 
  SelectionRange, 
  CellPosition,
  GridState,
  generateCSV,
  parseCSV,
  CellType,
  shiftFormulaReferences,
  getColumnIndex,
  sortGridData,
  ChartConfig,
  ChartType,
  computeChartData,
  findDataBoundary,
  DEFAULT_COL_WIDTH,
  DEFAULT_ROW_HEIGHT
} from '@/lib/spreadsheet-engine';

const INITIAL_ROWS = 50;
const INITIAL_COLS = 26;
const DEFAULT_SHEET = "Sheet1";
const HISTORY_LIMIT = 50;

export function useSpreadsheet() {
  const [workbook, setWorkbook] = useState<WorkbookState>({ 
    [DEFAULT_SHEET]: { grid: {}, charts: [], rowHeights: {}, colWidths: {} } 
  });
  const [history, setHistory] = useState<WorkbookState[]>([]);
  const [future, setFuture] = useState<WorkbookState[]>([]);
  const [clipboard, setClipboard] = useState<{ data: Record<string, Partial<CellData>>, rows: number, cols: number } | null>(null);
  
  const [activeSheetName, setActiveSheetName] = useState(DEFAULT_SHEET);
  const [rows, setRows] = useState(INITIAL_ROWS);
  const [cols, setCols] = useState(INITIAL_COLS);
  const [selectedCell, setSelectedCell] = useState<CellPosition | null>(null);
  const [selectionRange, setSelectionRange] = useState<SelectionRange | null>(null);
  const [editingCell, setEditingCell] = useState<CellPosition | null>(null);
  const [activeEditValue, setActiveEditValue] = useState<string>('');
  const [initialEditValue, setInitialEditValue] = useState<string | null>(null);
  const [documentName, setDocumentName] = useState("Untitled Federal Document");
  const [isSelecting, setIsSelecting] = useState(false);
  const [filterQuery, setFilterQuery] = useState('');
  const [userRole, setUserRole] = useState<'editor' | 'viewer'>('editor');
  
  const [isRowFrozen, setIsRowFrozen] = useState(false);
  const [isColFrozen, setIsColFrozen] = useState(false);

  const activeSheetData = useMemo(() => {
    const sheet = workbook[activeSheetName];
    return {
      grid: sheet?.grid || {},
      charts: sheet?.charts || [],
      rowHeights: sheet?.rowHeights || {},
      colWidths: sheet?.colWidths || {}
    };
  }, [workbook, activeSheetName]);

  const grid = activeSheetData.grid;
  const charts = activeSheetData.charts;
  const rowHeights = activeSheetData.rowHeights;
  const colWidths = activeSheetData.colWidths;

  const visibleRows = useMemo(() => {
    if (!filterQuery) return Array.from({ length: rows }, (_, i) => i);
    const query = filterQuery.toLowerCase();
    return Array.from({ length: rows }, (_, i) => i).filter(r => {
      for (let c = 0; c < cols; c++) {
        const id = `${getColumnLabel(c)}${r + 1}`;
        const val = (grid[id]?.value || '').toLowerCase();
        if (val.includes(query)) return true;
      }
      return false;
    });
  }, [rows, cols, grid, filterQuery]);

  const pushToHistory = useCallback((currentState: WorkbookState) => {
    setHistory(prev => [...prev.slice(-(HISTORY_LIMIT - 1)), currentState]);
    setFuture([]);
  }, []);

  const undo = useCallback(() => {
    if (history.length === 0 || userRole === 'viewer') return;
    const previous = history[history.length - 1];
    const newHistory = history.slice(0, history.length - 1);
    setFuture(prev => [workbook, ...prev.slice(0, HISTORY_LIMIT - 1)]);
    setHistory(newHistory);
    setWorkbook(previous);
  }, [history, workbook, userRole]);

  const redo = useCallback(() => {
    if (future.length === 0 || userRole === 'viewer') return;
    const next = future[0];
    const newFuture = future.slice(1);
    setHistory(prev => [...prev.slice(-(HISTORY_LIMIT - 1)), workbook]);
    setFuture(newFuture);
    setWorkbook(next);
  }, [future, workbook, userRole]);

  const reEvaluateWorkbook = useCallback((nextWorkbook: WorkbookState): WorkbookState => {
    const finalWorkbook: WorkbookState = {};
    Object.keys(nextWorkbook).forEach(sheetName => {
      const sheet = nextWorkbook[sheetName];
      const sheetGrid = sheet.grid || {};
      const reEvaluatedGrid: GridState = {};
      
      Object.keys(sheetGrid).forEach(key => {
        const cell = sheetGrid[key];
        if (cell.formula && cell.formula.startsWith('=')) {
          reEvaluatedGrid[key] = {
            ...cell,
            value: evaluateFormula(cell.formula, nextWorkbook, sheetName, key)
          };
        } else {
          reEvaluatedGrid[key] = cell;
        }
      });

      const updatedCharts = (sheet.charts || []).map(chart => ({
        ...chart,
        data: computeChartData(reEvaluatedGrid, chart.range)
      }));

      finalWorkbook[sheetName] = { 
        ...sheet,
        grid: reEvaluatedGrid, 
        charts: updatedCharts 
      };
    });
    return finalWorkbook;
  }, []);

  const updateCell = useCallback((row: number, col: number, data: Partial<CellData>) => {
    const cellId = `${getColumnLabel(col)}${row + 1}`;
    const activeGrid = grid;
    const currentCell = activeGrid[cellId];

    if (userRole === 'viewer') return;
    if (currentCell?.locked && !('locked' in data)) return;
    
    setWorkbook((prevWorkbook) => {
      const sheet = prevWorkbook[activeSheetName] || { grid: {}, charts: [], rowHeights: {}, colWidths: {} };
      const current = sheet.grid?.[cellId] || { value: '', formula: '' };
      const updated = { ...current, ...data };
      
      if (data.formula !== undefined) {
        updated.formula = data.formula;
        updated.value = evaluateFormula(data.formula, prevWorkbook, activeSheetName, cellId);
      } else if (data.value !== undefined) {
        if (!data.value.startsWith('=')) {
          updated.formula = '';
          updated.value = data.value;
        } else {
          updated.formula = data.value;
          updated.value = evaluateFormula(updated.formula, prevWorkbook, activeSheetName, cellId);
        }
      }

      if (updated.type === 'number' && isNaN(parseFloat(updated.value)) && !updated.formula) {
        updated.value = '0';
      } else if (updated.type === 'checkbox' && updated.value !== 'true' && updated.value !== 'false') {
        updated.value = 'false';
      }

      const nextWorkbook = { 
        ...prevWorkbook, 
        [activeSheetName]: { ...sheet, grid: { ...sheet.grid, [cellId]: updated } } 
      };

      return reEvaluateWorkbook(nextWorkbook);
    });
  }, [activeSheetName, grid, userRole, reEvaluateWorkbook]);

  const commitEdit = useCallback(() => {
    if (!editingCell) return;
    updateCell(editingCell.row, editingCell.col, { value: activeEditValue });
    setEditingCell(null);
    setActiveEditValue('');
    setInitialEditValue(null);
  }, [editingCell, activeEditValue, updateCell]);

  const startEditing = useCallback((pos: CellPosition | null, initialVal?: string | null) => {
    if (userRole === 'viewer') return;
    
    if (editingCell) commitEdit();

    setEditingCell(pos);
    if (pos) {
      const cellId = `${getColumnLabel(pos.col)}${pos.row + 1}`;
      const cell = grid[cellId];
      if (cell?.locked) {
        setEditingCell(null);
        return;
      }
      setActiveEditValue(initialVal !== undefined && initialVal !== null ? initialVal : (cell?.formula || cell?.value || ''));
      setInitialEditValue(initialVal ?? null);
    } else {
      setActiveEditValue('');
      setInitialEditValue(null);
    }
  }, [editingCell, commitEdit, grid, userRole]);

  const updateRowHeight = useCallback((rowIdx: number, height: number) => {
    if (userRole === 'viewer') return;
    setWorkbook(prev => {
      const sheet = prev[activeSheetName] || { grid: {}, charts: [], rowHeights: {}, colWidths: {} };
      return {
        ...prev,
        [activeSheetName]: {
          ...sheet,
          rowHeights: { ...(sheet.rowHeights || {}), [rowIdx]: Math.max(20, height) }
        }
      };
    });
  }, [activeSheetName, userRole]);

  const updateColWidth = useCallback((colIdx: number, width: number) => {
    if (userRole === 'viewer') return;
    setWorkbook(prev => {
      const sheet = prev[activeSheetName] || { grid: {}, charts: [], rowHeights: {}, colWidths: {} };
      return {
        ...prev,
        [activeSheetName]: {
          ...sheet,
          colWidths: { ...(sheet.colWidths || {}), [colIdx]: Math.max(40, width) }
        }
      };
    });
  }, [activeSheetName, userRole]);

  const copy = useCallback(() => {
    if (!selectionRange) return;
    const { start, end } = selectionRange;
    const minRow = Math.min(start.row, end.row);
    const maxRow = Math.max(start.row, end.row);
    const minCol = Math.min(start.col, end.col);
    const maxCol = Math.max(start.col, end.col);

    const copyData: Record<string, Partial<CellData>> = {};
    for (let r = minRow; r <= maxRow; r++) {
      for (let c = minCol; c <= maxCol; c++) {
        const id = `${getColumnLabel(c)}${r + 1}`;
        if (grid[id]) {
          const { value, formula, ...rest } = grid[id];
          copyData[`${r - minRow},${c - minCol}`] = { value, formula, ...rest };
        }
      }
    }
    setClipboard({ data: copyData, rows: maxRow - minRow + 1, cols: maxCol - minCol + 1 });
  }, [selectionRange, grid]);

  const paste = useCallback(() => {
    if (!clipboard || !selectedCell || userRole === 'viewer') return;
    pushToHistory(workbook);
    
    setWorkbook(prev => {
      const sheet = prev[activeSheetName] || { grid: {}, charts: [], rowHeights: {}, colWidths: {} };
      const nextGrid = { ...(sheet.grid || {}) };

      Object.entries(clipboard.data).forEach(([relPos, cellData]) => {
        const [relRow, relCol] = relPos.split(',').map(Number);
        const targetRow = selectedCell.row + relRow;
        const targetCol = selectedCell.col + relCol;
        
        if (targetRow < rows && targetCol < cols) {
          const targetId = `${getColumnLabel(targetCol)}${targetRow + 1}`;
          if (!nextGrid[targetId]?.locked) {
            nextGrid[targetId] = { ...nextGrid[targetId], ...cellData } as CellData;
          }
        }
      });

      return reEvaluateWorkbook({ ...prev, [activeSheetName]: { ...sheet, grid: nextGrid } });
    });
  }, [clipboard, selectedCell, rows, cols, userRole, activeSheetName, workbook, pushToHistory, reEvaluateWorkbook]);

  const addChart = useCallback((type: ChartType, title: string) => {
    if (!selectionRange || userRole === 'viewer') return;
    const startLabel = `${getColumnLabel(selectionRange.start.col)}${selectionRange.start.row + 1}`;
    const endLabel = `${getColumnLabel(selectionRange.end.col)}${selectionRange.end.row + 1}`;
    const range = `${startLabel}:${endLabel}`;

    setWorkbook(prev => {
      pushToHistory(prev);
      const sheet = prev[activeSheetName] || { grid: {}, charts: [], rowHeights: {}, colWidths: {} };
      const newChart: ChartConfig = {
        id: Math.random().toString(36).substr(2, 9),
        type,
        title,
        range,
        data: computeChartData(sheet.grid || {}, range)
      };
      
      const nextWorkbook = {
        ...prev,
        [activeSheetName]: {
          ...sheet,
          charts: [...(sheet.charts || []), newChart]
        }
      };
      return nextWorkbook;
    });
  }, [activeSheetName, selectionRange, userRole, pushToHistory]);

  const removeChart = useCallback((id: string) => {
    if (userRole === 'viewer') return;
    setWorkbook(prev => {
      pushToHistory(prev);
      const sheet = prev[activeSheetName] || { grid: {}, charts: [], rowHeights: {}, colWidths: {} };
      return {
        ...prev,
        [activeSheetName]: {
          ...sheet,
          charts: (sheet.charts || []).filter(c => c.id !== id)
        }
      };
    });
  }, [activeSheetName, userRole, pushToHistory]);

  const sortRows = useCallback((colIdx: number, direction: 'asc' | 'desc') => {
    if (userRole === 'viewer') return;
    setWorkbook(prev => {
      pushToHistory(prev);
      const sheet = prev[activeSheetName] || { grid: {}, charts: [], rowHeights: {}, colWidths: {} };
      const sortedGrid = sortGridData(sheet.grid || {}, rows, cols, colIdx, direction);
      const nextWorkbook = { ...prev, [activeSheetName]: { ...sheet, grid: sortedGrid } };
      return reEvaluateWorkbook(nextWorkbook);
    });
  }, [activeSheetName, rows, cols, userRole, pushToHistory, reEvaluateWorkbook]);

  const insertRow = useCallback((index: number) => {
    if (userRole === 'viewer') return;
    setWorkbook(prev => {
      pushToHistory(prev);
      const nextWorkbook = { ...prev };
      const sheet = prev[activeSheetName] || { grid: {}, charts: [], rowHeights: {}, colWidths: {} };
      const nextGrid: GridState = {};

      Object.entries(sheet.grid || {}).forEach(([key, cell]) => {
        const match = key.match(/^([A-Z]+)(\d+)$/);
        if (!match) return;
        const colLabel = match[1];
        let row = parseInt(match[2], 10);
        if (row > index) row += 1;
        const newKey = `${colLabel}${row}`;
        nextGrid[newKey] = {
          ...cell,
          formula: cell.formula ? shiftFormulaReferences(cell.formula, 'row', index, 1) : ''
        };
      });

      nextWorkbook[activeSheetName] = { ...sheet, grid: nextGrid };
      setRows(r => r + 1);
      return reEvaluateWorkbook(nextWorkbook);
    });
  }, [activeSheetName, userRole, pushToHistory, reEvaluateWorkbook]);

  const deleteRow = useCallback((index: number) => {
    if (userRole === 'viewer') return;
    setWorkbook(prev => {
      pushToHistory(prev);
      const nextWorkbook = { ...prev };
      const sheet = prev[activeSheetName] || { grid: {}, charts: [], rowHeights: {}, colWidths: {} };
      const nextGrid: GridState = {};

      Object.entries(sheet.grid || {}).forEach(([key, cell]) => {
        const match = key.match(/^([A-Z]+)(\d+)$/);
        if (!match) return;
        const colLabel = match[1];
        let row = parseInt(match[2], 10);
        if (row === index) return;
        if (row > index) row -= 1;
        const newKey = `${colLabel}${row}`;
        nextGrid[newKey] = {
          ...cell,
          formula: cell.formula ? shiftFormulaReferences(cell.formula, 'row', index, -1) : ''
        };
      });

      nextWorkbook[activeSheetName] = { ...sheet, grid: nextGrid };
      setRows(r => Math.max(1, r - 1));
      return reEvaluateWorkbook(nextWorkbook);
    });
  }, [activeSheetName, userRole, pushToHistory, reEvaluateWorkbook]);

  const insertCol = useCallback((index: number) => {
    if (userRole === 'viewer') return;
    setWorkbook(prev => {
      pushToHistory(prev);
      const nextWorkbook = { ...prev };
      const sheet = prev[activeSheetName] || { grid: {}, charts: [], rowHeights: {}, colWidths: {} };
      const nextGrid: GridState = {};

      Object.entries(sheet.grid || {}).forEach(([key, cell]) => {
        const match = key.match(/^([A-Z]+)(\d+)$/);
        if (!match) return;
        let colLabel = match[1];
        const row = match[2];
        let colIdx = getColumnIndex(colLabel);
        if (colIdx >= index) colIdx += 1;
        const newKey = `${getColumnLabel(colIdx)}${row}`;
        nextGrid[newKey] = {
          ...cell,
          formula: cell.formula ? shiftFormulaReferences(cell.formula, 'col', index, 1) : ''
        };
      });

      nextWorkbook[activeSheetName] = { ...sheet, grid: nextGrid };
      setCols(c => c + 1);
      return reEvaluateWorkbook(nextWorkbook);
    });
  }, [activeSheetName, userRole, pushToHistory, reEvaluateWorkbook]);

  const deleteCol = useCallback((index: number) => {
    if (userRole === 'viewer') return;
    setWorkbook(prev => {
      pushToHistory(prev);
      const nextWorkbook = { ...prev };
      const sheet = prev[activeSheetName] || { grid: {}, charts: [], rowHeights: {}, colWidths: {} };
      const nextGrid: GridState = {};

      Object.entries(sheet.grid || {}).forEach(([key, cell]) => {
        const match = key.match(/^([A-Z]+)(\d+)$/);
        if (!match) return;
        const colLabel = match[1];
        const row = match[2];
        let colIdx = getColumnIndex(colLabel);
        if (colIdx === index) return;
        if (colIdx > index) colIdx -= 1;
        const newKey = `${getColumnLabel(colIdx)}${row}`;
        nextGrid[newKey] = {
          ...cell,
          formula: cell.formula ? shiftFormulaReferences(cell.formula, 'col', index, -1) : ''
        };
      });

      nextWorkbook[activeSheetName] = { ...sheet, grid: nextGrid };
      setCols(c => Math.max(1, c - 1));
      return reEvaluateWorkbook(nextWorkbook);
    });
  }, [activeSheetName, userRole, pushToHistory, reEvaluateWorkbook]);

  const mergeCells = useCallback(() => {
    if (!selectionRange || userRole === 'viewer') return;
    const { start, end } = selectionRange;
    const minRow = Math.min(start.row, end.row);
    const maxRow = Math.max(start.row, end.row);
    const minCol = Math.min(start.col, end.col);
    const maxCol = Math.max(start.col, end.col);

    if (minRow === maxRow && minCol === maxCol) return;

    const rowSpan = maxRow - minRow + 1;
    const colSpan = maxCol - minCol + 1;
    const masterId = `${getColumnLabel(minCol)}${minRow + 1}`;

    setWorkbook(prev => {
      pushToHistory(prev);
      const sheet = prev[activeSheetName] || { grid: {}, charts: [], rowHeights: {}, colWidths: {} };
      const nextGrid = { ...(sheet.grid || {}) };

      nextGrid[masterId] = {
        ...nextGrid[masterId] || { value: '', formula: '' },
        rowSpan,
        colSpan
      };

      for (let r = minRow; r <= maxRow; r++) {
        for (let c = minCol; c <= maxCol; c++) {
          const id = `${getColumnLabel(c)}${r + 1}`;
          if (id !== masterId) {
            nextGrid[id] = {
              ...nextGrid[id] || { value: '', formula: '' },
              mergedInto: masterId,
              rowSpan: undefined,
              colSpan: undefined
            };
          }
        }
      }

      return { ...prev, [activeSheetName]: { ...sheet, grid: nextGrid } };
    });
  }, [selectionRange, userRole, activeSheetName, pushToHistory]);

  const unmergeCells = useCallback(() => {
    if (!selectedCell || userRole === 'viewer') return;
    const masterId = `${getColumnLabel(selectedCell.col)}${selectedCell.row + 1}`;
    
    setWorkbook(prev => {
      const sheet = prev[activeSheetName] || { grid: {}, charts: [], rowHeights: {}, colWidths: {} };
      const master = sheet.grid?.[masterId];
      if (!master || (!master.rowSpan && !master.colSpan)) return prev;

      pushToHistory(prev);
      const nextGrid = { ...sheet.grid };
      const rowSpan = master.rowSpan || 1;
      const colSpan = master.colSpan || 1;

      nextGrid[masterId] = { ...master, rowSpan: undefined, colSpan: undefined };

      for (let r = selectedCell.row; r < selectedCell.row + rowSpan; r++) {
        for (let c = selectedCell.col; c < selectedCell.col + colSpan; c++) {
          const id = `${getColumnLabel(c)}${r + 1}`;
          if (id !== masterId) {
            if (nextGrid[id]?.mergedInto === masterId) {
              const { mergedInto, ...rest } = nextGrid[id];
              nextGrid[id] = rest as CellData;
            }
          }
        }
      }

      return { ...prev, [activeSheetName]: { ...sheet, grid: nextGrid } };
    });
  }, [selectedCell, userRole, activeSheetName, pushToHistory]);

  const addSheet = useCallback(() => {
    if (userRole === 'viewer') return;
    pushToHistory(workbook);
    const newName = `Sheet${Object.keys(workbook).length + 1}`;
    setWorkbook(prev => ({ ...prev, [newName]: { grid: {}, charts: [], rowHeights: {}, colWidths: {} } }));
    setActiveSheetName(newName);
  }, [workbook, userRole, pushToHistory]);

  const removeSheet = useCallback((name: string) => {
    if (Object.keys(workbook).length <= 1 || userRole === 'viewer') return;
    pushToHistory(workbook);
    setWorkbook(prev => {
      const next = { ...prev };
      delete next[name];
      return next;
    });
    if (activeSheetName === name) {
      setActiveSheetName(Object.keys(workbook).find(n => n !== name) || DEFAULT_SHEET);
    }
  }, [workbook, activeSheetName, userRole, pushToHistory]);

  const renameSheet = useCallback((oldName: string, newName: string) => {
    if (!newName || (workbook[newName] && oldName !== newName) || userRole === 'viewer') return;
    pushToHistory(workbook);
    setWorkbook(prev => {
      const next = { ...prev };
      next[newName] = next[oldName];
      delete next[oldName];
      return next;
    });
    if (activeSheetName === oldName) setActiveSheetName(newName);
  }, [workbook, activeSheetName, userRole, pushToHistory]);

  const handleCellMouseDown = useCallback((row: number, col: number, shiftKey: boolean) => {
    const pos = { row, col };
    setIsSelecting(true);
    
    if (editingCell && (editingCell.row !== row || editingCell.col !== col)) {
      commitEdit();
    }

    if (shiftKey && selectedCell) {
      setSelectionRange({ start: selectedCell, end: pos });
    } else {
      setSelectedCell(pos);
      setSelectionRange({ start: pos, end: pos });
    }
  }, [selectedCell, editingCell, commitEdit]);

  const handleCellMouseEnter = useCallback((row: number, col: number) => {
    if (isSelecting && selectedCell) {
      const pos = { row, col };
      setSelectionRange({ start: selectedCell, end: pos });
    }
  }, [isSelecting, selectedCell]);

  const handleMouseUp = useCallback(() => {
    setIsSelecting(false);
  }, []);

  const exportCSV = useCallback(() => {
    const csvContent = generateCSV(grid, rows, cols);
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', `${documentName || 'spreadsheet'}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }, [grid, rows, cols, documentName]);

  const importCSV = useCallback((file: File) => {
    if (userRole === 'viewer') return;
    const reader = new FileReader();
    reader.onload = (e) => {
      const content = e.target?.result as string;
      if (content) {
        const importedGrid = parseCSV(content);
        pushToHistory(workbook);
        setWorkbook(prev => {
          const sheet = prev[activeSheetName] || { grid: {}, charts: [], rowHeights: {}, colWidths: {} };
          const next = { ...prev, [activeSheetName]: { ...sheet, grid: importedGrid } };
          return reEvaluateWorkbook(next);
        });
      }
    };
    reader.readAsText(file);
  }, [workbook, activeSheetName, userRole, pushToHistory, reEvaluateWorkbook]);

  const handleKeyDown = useCallback((e: any) => {
    if ((e.ctrlKey || e.metaKey) && e.key === 'z') {
      e.preventDefault();
      if (e.shiftKey) redo(); else undo();
      return;
    }
    if ((e.ctrlKey || e.metaKey) && e.key === 'y') {
      e.preventDefault();
      redo();
      return;
    }

    if ((e.ctrlKey || e.metaKey) && e.key === 'c' && !editingCell) {
      e.preventDefault();
      copy();
      return;
    }
    if ((e.ctrlKey || e.metaKey) && e.key === 'v' && !editingCell) {
      e.preventDefault();
      paste();
      return;
    }

    if (!selectedCell) return;
    const { row, col } = selectedCell;
    const cellId = `${getColumnLabel(col)}${row + 1}`;
    const cell = grid[cellId];

    const isNavigationKey = ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Tab', 'Enter'].includes(e.key);

    const moveSelection = (nextRow: number, nextCol: number, shift: boolean) => {
      const nextPos = { row: nextRow, col: nextCol };
      if (shift) {
        setSelectionRange(prev => prev ? { ...prev, end: nextPos } : { start: selectedCell, end: nextPos });
      } else {
        setSelectedCell(nextPos);
        setSelectionRange({ start: nextPos, end: nextPos });
      }
    };

    if (editingCell) {
      if (isNavigationKey) {
        e.preventDefault();
        commitEdit();
        
        // Move selection based on key
        if (e.key === 'ArrowUp') moveSelection(Math.max(0, row - 1), col, false);
        else if (e.key === 'ArrowDown') moveSelection(Math.min(rows - 1, row + 1), col, false);
        else if (e.key === 'ArrowLeft') moveSelection(row, Math.max(0, col - 1), false);
        else if (e.key === 'ArrowRight') moveSelection(row, Math.min(cols - 1, col + 1), false);
        else if (e.key === 'Enter') moveSelection(Math.min(rows - 1, row + 1), col, false);
        else if (e.key === 'Tab') moveSelection(row, e.shiftKey ? Math.max(0, col - 1) : Math.min(cols - 1, col + 1), false);
        
        return;
      } else if (e.key === 'Escape') {
        setEditingCell(null);
        setActiveEditValue('');
        return;
      } else {
        return;
      }
    }

    if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key === '+') {
      e.preventDefault();
      insertRow(row + 1);
      return;
    }
    if ((e.ctrlKey || e.metaKey) && e.key === '-') {
      e.preventDefault();
      deleteRow(row + 1);
      return;
    }

    switch (e.key) {
      case 'ArrowUp': 
        e.preventDefault(); 
        if (e.ctrlKey || e.metaKey) {
          const bound = findDataBoundary(grid, row, col, 'up', rows, cols);
          moveSelection(bound.row, bound.col, e.shiftKey);
        } else {
          moveSelection(Math.max(0, row - 1), col, e.shiftKey); 
        }
        break;
      case 'ArrowDown': 
        e.preventDefault(); 
        if (e.ctrlKey || e.metaKey) {
          const bound = findDataBoundary(grid, row, col, 'down', rows, cols);
          moveSelection(bound.row, bound.col, e.shiftKey);
        } else {
          moveSelection(Math.min(rows - 1, row + 1), col, e.shiftKey); 
        }
        break;
      case 'ArrowLeft': 
        e.preventDefault(); 
        if (e.ctrlKey || e.metaKey) {
          const bound = findDataBoundary(grid, row, col, 'left', rows, cols);
          moveSelection(bound.row, bound.col, e.shiftKey);
        } else {
          moveSelection(row, Math.max(0, col - 1), e.shiftKey); 
        }
        break;
      case 'ArrowRight': 
        e.preventDefault(); 
        if (e.ctrlKey || e.metaKey) {
          const bound = findDataBoundary(grid, row, col, 'right', rows, cols);
          moveSelection(bound.row, bound.col, e.shiftKey);
        } else {
          moveSelection(row, Math.min(cols - 1, col + 1), e.shiftKey); 
        }
        break;
      case 'Enter': 
        if (userRole === 'editor' && !cell?.locked) {
          e.preventDefault(); 
          if (!editingCell) {
            startEditing(selectedCell);
          } else {
            const nextRow = Math.min(rows - 1, row + 1);
            moveSelection(nextRow, col, false);
          }
        }
        break;
      case 'Tab': 
        e.preventDefault();
        const nextColTab = e.shiftKey ? Math.max(0, col - 1) : Math.min(cols - 1, col + 1);
        moveSelection(row, nextColTab, false);
        break;
      case 'Backspace':
      case 'Delete':
        if (userRole === 'editor' && !editingCell) {
          pushToHistory(workbook);
          if (selectionRange) {
            const { start, end } = selectionRange;
            const minRow = Math.min(start.row, end.row);
            const maxRow = Math.max(start.row, end.row);
            const minCol = Math.min(start.col, end.col);
            const maxCol = Math.max(start.col, end.col);
            
            setWorkbook(prev => {
              const sheet = prev[activeSheetName];
              const nextGrid = { ...sheet.grid };
              for (let r = minRow; r <= maxRow; r++) {
                for (let c = minCol; c <= maxCol; c++) {
                  const id = `${getColumnLabel(c)}${r + 1}`;
                  if (!nextGrid[id]?.locked) {
                    nextGrid[id] = { ...nextGrid[id], value: '', formula: '' };
                  }
                }
              }
              return reEvaluateWorkbook({ ...prev, [activeSheetName]: { ...sheet, grid: nextGrid } });
            });
          } else if (selectedCell) {
            updateCell(row, col, { value: '', formula: '' });
          }
        }
        break;
      case 'F2':
        if (userRole === 'editor' && !cell?.locked) {
          e.preventDefault();
          startEditing(selectedCell);
        }
        break;
      default:
        if (e.key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey && userRole === 'editor' && !cell?.locked) {
          startEditing(selectedCell, e.key);
        }
        break;
    }
  }, [selectedCell, editingCell, selectionRange, rows, cols, grid, userRole, copy, paste, undo, redo, insertRow, deleteRow, updateCell, workbook, pushToHistory, activeSheetName, reEvaluateWorkbook, commitEdit, startEditing]);

  return {
    workbook,
    grid,
    charts,
    rowHeights,
    colWidths,
    activeSheetName,
    sheetNames: Object.keys(workbook),
    rows,
    cols,
    visibleRows,
    selectedCell,
    selectionRange,
    editingCell,
    activeEditValue,
    setActiveEditValue,
    initialEditValue,
    documentName,
    filterQuery,
    userRole,
    isRowFrozen,
    isColFrozen,
    setIsRowFrozen,
    setIsColFrozen,
    setFilterQuery,
    setDocumentName,
    setActiveSheetName,
    setUserRole,
    addSheet,
    removeSheet,
    renameSheet,
    startEditing,
    commitEdit,
    updateCell,
    updateRowHeight,
    updateColWidth,
    insertRow,
    deleteRow,
    insertCol,
    deleteCol,
    mergeCells,
    unmergeCells,
    sortRows,
    handleCellMouseDown,
    handleCellMouseEnter,
    handleMouseUp,
    handleKeyDown,
    setWorkbook,
    undo,
    redo,
    history,
    setHistory,
    future,
    setFuture,
    canUndo: history.length > 0 && userRole === 'editor',
    canRedo: future.length > 0 && userRole === 'editor',
    exportCSV,
    importCSV,
    addChart,
    removeChart,
    copy,
    paste
  };
}
