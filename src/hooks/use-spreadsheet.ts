"use client"

import { useState, useCallback } from 'react';
import { GridState, CellData, evaluateFormula, getColumnLabel, SelectionRange, CellPosition } from '@/lib/spreadsheet-engine';

const INITIAL_ROWS = 50;
const INITIAL_COLS = 26;

export function useSpreadsheet() {
  const [grid, setGrid] = useState<GridState>({});
  const [rows, setRows] = useState(INITIAL_ROWS);
  const [cols, setCols] = useState(INITIAL_COLS);
  const [selectedCell, setSelectedCell] = useState<CellPosition | null>(null);
  const [selectionRange, setSelectionRange] = useState<SelectionRange | null>(null);
  const [editingCell, setEditingCell] = useState<CellPosition | null>(null);
  const [sheetName, setSheetName] = useState("Untitled Federal Document");
  const [isSelecting, setIsSelecting] = useState(false);

  const updateCell = useCallback((row: number, col: number, data: Partial<CellData>) => {
    const cellId = `${getColumnLabel(col)}${row + 1}`;
    
    setGrid((prev) => {
      const current = prev[cellId] || { value: '', formula: '' };
      const updated = { ...current, ...data };
      
      // Update local logic for the specific cell
      if (data.formula !== undefined) {
        updated.value = evaluateFormula(data.formula, prev, cellId);
      } else if (data.value !== undefined) {
        if (!data.value.startsWith('=')) {
          updated.formula = '';
          updated.value = data.value;
        } else {
          updated.formula = data.value;
          updated.value = evaluateFormula(updated.formula, prev, cellId);
        }
      }

      const nextGrid = { ...prev, [cellId]: updated };

      // Re-evaluate the entire grid to handle cascading dependencies
      // In a production app, we'd use a dependency graph for performance.
      const reEvaluatedGrid: GridState = {};
      Object.keys(nextGrid).forEach(key => {
        const cell = nextGrid[key];
        if (cell.formula && cell.formula.startsWith('=')) {
          reEvaluatedGrid[key] = {
            ...cell,
            value: evaluateFormula(cell.formula, nextGrid, key)
          };
        } else {
          reEvaluatedGrid[key] = cell;
        }
      });

      return reEvaluatedGrid;
    });
  }, []);

  const handleCellMouseDown = useCallback((row: number, col: number, shiftKey: boolean) => {
    const pos = { row, col };
    setIsSelecting(true);
    
    if (shiftKey && selectedCell) {
      setSelectionRange({ start: selectedCell, end: pos });
      setEditingCell(null);
    } else {
      setSelectedCell(pos);
      setSelectionRange({ start: pos, end: pos });
      setEditingCell(pos);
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

  const handleKeyDown = useCallback((e: React.KeyboardEvent) => {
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
    grid,
    rows,
    cols,
    selectedCell,
    selectionRange,
    editingCell,
    sheetName,
    setSheetName,
    setEditingCell,
    updateCell,
    handleCellMouseDown,
    handleCellMouseEnter,
    handleMouseUp,
    handleKeyDown,
    setRows,
    setCols,
    setGrid
  };
}
