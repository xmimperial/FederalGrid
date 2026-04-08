"use client"

import { useState, useCallback, useEffect } from 'react';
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
      
      if (data.formula !== undefined) {
        updated.value = evaluateFormula(data.formula, prev);
      } else if (data.value !== undefined) {
        if (!data.value.startsWith('=')) {
          updated.formula = '';
        } else {
          updated.formula = data.value;
          updated.value = evaluateFormula(updated.formula, prev);
        }
      }

      const nextGrid = { ...prev, [cellId]: updated };

      // Re-evaluate all formulas in the grid to handle dependencies
      Object.keys(nextGrid).forEach(key => {
        if (nextGrid[key].formula && nextGrid[key].formula.startsWith('=')) {
          nextGrid[key].value = evaluateFormula(nextGrid[key].formula, nextGrid);
        }
      });

      return nextGrid;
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
      // Single tap to edit
      setEditingCell(pos);
    }
  }, [selectedCell]);

  const handleCellMouseEnter = useCallback((row: number, col: number) => {
    if (isSelecting && selectedCell) {
      const pos = { row, col };
      setSelectionRange({ start: selectedCell, end: pos });
      
      // If we are selecting a range (dragging), we shouldn't be editing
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
        // Don't auto-edit on enter to move down, just select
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
        // Optional: enable editing on arrow move? Usually arrow just selects.
        // But user wants "Tap to write", which we handle in MouseDown.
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
        // Start editing on alphanumeric key press if not already editing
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
