"use client"

import { useState, useCallback, useEffect } from 'react';
import { GridState, CellData, evaluateFormula, getColumnLabel } from '@/lib/spreadsheet-engine';

const INITIAL_ROWS = 50;
const INITIAL_COLS = 26;

export function useSpreadsheet() {
  const [grid, setGrid] = useState<GridState>({});
  const [rows, setRows] = useState(INITIAL_ROWS);
  const [cols, setCols] = useState(INITIAL_COLS);
  const [selectedCell, setSelectedCell] = useState<{ row: number; col: number } | null>(null);
  const [editingCell, setEditingCell] = useState<{ row: number; col: number } | null>(null);
  const [sheetName, setSheetName] = useState("Untitled Federal Document");

  const updateCell = useCallback((row: number, col: number, data: Partial<CellData>) => {
    const cellId = `${getColumnLabel(col)}${row + 1}`;
    setGrid((prev) => {
      const current = prev[cellId] || { value: '', formula: '' };
      const updated = { ...current, ...data };
      
      // If formula is set, evaluate it
      if (data.formula !== undefined) {
        updated.value = evaluateFormula(data.formula, prev);
      } else if (data.value !== undefined) {
        // If direct value is set and it's not a formula, clear the formula
        if (!data.value.startsWith('=')) {
          updated.formula = '';
        } else {
          updated.formula = data.value;
          updated.value = evaluateFormula(updated.formula, prev);
        }
      }

      const nextGrid = { ...prev, [cellId]: updated };

      // Re-evaluate all formulas that might depend on this cell
      // (Simplified approach: re-evaluate everything that has a formula)
      Object.keys(nextGrid).forEach(key => {
        if (nextGrid[key].formula.startsWith('=')) {
          nextGrid[key].value = evaluateFormula(nextGrid[key].formula, nextGrid);
        }
      });

      return nextGrid;
    });
  }, []);

  const handleKeyDown = useCallback((e: React.KeyboardEvent) => {
    if (!selectedCell) return;

    const { row, col } = selectedCell;

    // Handle Tab and Enter keys even when editing to move selection and commit
    if (editingCell) {
      if (e.key === 'Tab') {
        e.preventDefault();
        const nextCell = e.shiftKey 
          ? { row, col: Math.max(0, col - 1) } 
          : { row, col: Math.min(cols - 1, col + 1) };
        setSelectedCell(nextCell);
        setEditingCell(nextCell); // Immediately start editing the next cell
        return;
      }
      if (e.key === 'Enter') {
        e.preventDefault();
        setEditingCell(null);
        setSelectedCell({ row: Math.min(rows - 1, row + 1), col });
        return;
      }
      // Let other keys be handled by the input field
      return;
    }

    switch (e.key) {
      case 'ArrowUp':
        e.preventDefault();
        setSelectedCell({ row: Math.max(0, row - 1), col });
        break;
      case 'ArrowDown':
        e.preventDefault();
        setSelectedCell({ row: Math.min(rows - 1, row + 1), col });
        break;
      case 'ArrowLeft':
        e.preventDefault();
        setSelectedCell({ row, col: Math.max(0, col - 1) });
        break;
      case 'ArrowRight':
        e.preventDefault();
        setSelectedCell({ row, col: Math.min(cols - 1, col + 1) });
        break;
      case 'Enter':
        e.preventDefault();
        setEditingCell(selectedCell);
        break;
      case 'Tab':
        e.preventDefault();
        const nextCell = e.shiftKey 
          ? { row, col: Math.max(0, col - 1) } 
          : { row, col: Math.min(cols - 1, col + 1) };
        setSelectedCell(nextCell);
        setEditingCell(nextCell);
        break;
      case 'Backspace':
      case 'Delete':
        updateCell(row, col, { value: '', formula: '' });
        break;
    }
  }, [selectedCell, editingCell, rows, cols, updateCell]);

  return {
    grid,
    rows,
    cols,
    selectedCell,
    editingCell,
    sheetName,
    setSheetName,
    setSelectedCell,
    setEditingCell,
    updateCell,
    handleKeyDown,
    setRows,
    setCols,
    setGrid
  };
}
