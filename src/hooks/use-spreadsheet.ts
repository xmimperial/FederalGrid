"use client"

import { useState, useCallback, useMemo } from 'react';
import { 
  WorkbookState, 
  CellData, 
  evaluateFormula, 
  getColumnLabel, 
  SelectionRange, 
  CellPosition,
  GridState
} from '@/lib/spreadsheet-engine';

const INITIAL_ROWS = 50;
const INITIAL_COLS = 26;
const DEFAULT_SHEET = "Sheet1";

export function useSpreadsheet() {
  const [workbook, setWorkbook] = useState<WorkbookState>({ [DEFAULT_SHEET]: {} });
  const [activeSheetName, setActiveSheetName] = useState(DEFAULT_SHEET);
  const [rows, setRows] = useState(INITIAL_ROWS);
  const [cols, setCols] = useState(INITIAL_COLS);
  const [selectedCell, setSelectedCell] = useState<CellPosition | null>(null);
  const [selectionRange, setSelectionRange] = useState<SelectionRange | null>(null);
  const [editingCell, setEditingCell] = useState<CellPosition | null>(null);
  const [documentName, setDocumentName] = useState("Untitled Federal Document");
  const [isSelecting, setIsSelecting] = useState(false);

  const grid = useMemo(() => workbook[activeSheetName] || {}, [workbook, activeSheetName]);

  const updateCell = useCallback((row: number, col: number, data: Partial<CellData>) => {
    const cellId = `${getColumnLabel(col)}${row + 1}`;
    
    setWorkbook((prevWorkbook) => {
      const activeGrid = prevWorkbook[activeSheetName] || {};
      const current = activeGrid[cellId] || { value: '', formula: '' };
      const updated = { ...current, ...data };
      
      // Update cell values and formulas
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

      const nextWorkbook = { 
        ...prevWorkbook, 
        [activeSheetName]: { ...activeGrid, [cellId]: updated } 
      };

      // Cascade re-evaluation across the entire workbook
      const finalWorkbook: WorkbookState = {};
      Object.keys(nextWorkbook).forEach(sheetName => {
        const sheetGrid = nextWorkbook[sheetName];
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
        finalWorkbook[sheetName] = reEvaluatedGrid;
      });

      return finalWorkbook;
    });
  }, [activeSheetName]);

  const addSheet = useCallback(() => {
    const newName = `Sheet${Object.keys(workbook).length + 1}`;
    setWorkbook(prev => ({ ...prev, [newName]: {} }));
    setActiveSheetName(newName);
  }, [workbook]);

  const removeSheet = useCallback((name: string) => {
    if (Object.keys(workbook).length <= 1) return;
    setWorkbook(prev => {
      const next = { ...prev };
      delete next[name];
      return next;
    });
    if (activeSheetName === name) {
      setActiveSheetName(Object.keys(workbook).find(n => n !== name) || DEFAULT_SHEET);
    }
  }, [workbook, activeSheetName]);

  const renameSheet = useCallback((oldName: string, newName: string) => {
    if (!newName || (workbook[newName] && oldName !== newName)) return;
    setWorkbook(prev => {
      const next = { ...prev };
      next[newName] = next[oldName];
      delete next[oldName];
      return next;
    });
    if (activeSheetName === oldName) setActiveSheetName(newName);
  }, [workbook, activeSheetName]);

  const handleCellMouseDown = useCallback((row: number, col: number, shiftKey: boolean) => {
    const pos = { row, col };
    setIsSelecting(true);
    
    if (shiftKey && selectedCell) {
      setSelectionRange({ start: selectedCell, end: pos });
      setEditingCell(null);
    } else {
      setSelectedCell(pos);
      setSelectionRange({ start: pos, end: pos });
      setEditingCell(pos); // Enable single tap editing
    }
  }, [selectedCell]);

  const handleCellMouseEnter = useCallback((row: number, col: number) => {
    if (isSelecting && selectedCell) {
      const pos = { row, col };
      setSelectionRange({ start: selectedCell, end: pos });
      if (selectedCell.row !== row || selectedCell.col !== col) {
        setEditingCell(null);
      }
    }
  }, [isSelecting, selectedCell]);

  const handleMouseUp = useCallback(() => {
    setIsSelecting(false);
  }, []);

  const handleKeyDown = useCallback((e: any) => {
    if (!selectedCell) return;

    const { row, col } = selectedCell;

    if (editingCell) {
      if (e.key === 'Tab') {
        e.preventDefault();
        const nextCol = e.shiftKey ? Math.max(0, col - 1) : Math.min(cols - 1, col + 1);
        const nextPos = { row, col: nextCol };
        setSelectedCell(nextPos);
        setSelectionRange({ start: nextPos, end: nextPos });
        setEditingCell(nextPos);
        return;
      }
      if (e.key === 'Enter') {
        e.preventDefault();
        setEditingCell(null);
        const nextRow = Math.min(rows - 1, row + 1);
        const nextPos = { row: nextRow, col };
        setSelectedCell(nextPos);
        setSelectionRange({ start: nextPos, end: nextPos });
        return;
      }
      if (e.key === 'Escape') {
        setEditingCell(null);
        return;
      }
      return;
    }

    const moveSelection = (nextRow: number, nextCol: number, shift: boolean) => {
      const nextPos = { row: nextRow, col: nextCol };
      if (shift) {
        setSelectionRange(prev => prev ? { ...prev, end: nextPos } : { start: selectedCell, end: nextPos });
        setEditingCell(null);
      } else {
        setSelectedCell(nextPos);
        setSelectionRange({ start: nextPos, end: nextPos });
      }
    };

    switch (e.key) {
      case 'ArrowUp':
        e.preventDefault();
        moveSelection(Math.max(0, row - 1), col, e.shiftKey);
        break;
      case 'ArrowDown':
        e.preventDefault();
        moveSelection(Math.min(rows - 1, row + 1), col, e.shiftKey);
        break;
      case 'ArrowLeft':
        e.preventDefault();
        moveSelection(row, Math.max(0, col - 1), e.shiftKey);
        break;
      case 'ArrowRight':
        e.preventDefault();
        moveSelection(row, Math.min(cols - 1, col + 1), e.shiftKey);
        break;
      case 'Enter':
        e.preventDefault();
        setEditingCell(selectedCell);
        break;
      case 'Tab':
        e.preventDefault();
        const nextCol = e.shiftKey ? Math.max(0, col - 1) : Math.min(cols - 1, col + 1);
        const nextPos = { row, col: nextCol };
        setSelectedCell(nextPos);
        setSelectionRange({ start: nextPos, end: nextPos });
        setEditingCell(nextPos);
        break;
      case 'Backspace':
      case 'Delete':
        updateCell(row, col, { value: '', formula: '' });
        break;
      default:
        if (e.key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey) {
          setEditingCell(selectedCell);
        }
        break;
    }
  }, [selectedCell, editingCell, rows, cols, updateCell]);

  return {
    workbook,
    grid,
    activeSheetName,
    sheetNames: Object.keys(workbook),
    rows,
    cols,
    selectedCell,
    selectionRange,
    editingCell,
    documentName,
    setDocumentName,
    setActiveSheetName,
    addSheet,
    removeSheet,
    renameSheet,
    setEditingCell,
    updateCell,
    handleCellMouseDown,
    handleCellMouseEnter,
    handleMouseUp,
    handleKeyDown,
    setWorkbook
  };
}