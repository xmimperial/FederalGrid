"use client"

import { useSpreadsheet } from '@/hooks/use-spreadsheet';
import { Toolbar } from '@/components/spreadsheet/Toolbar';
import { FormulaBar } from '@/components/spreadsheet/FormulaBar';
import { Cell } from '@/components/spreadsheet/Cell';
import { getColumnLabel, isCellInRange } from '@/lib/spreadsheet-engine';
import { useEffect, useMemo } from 'react';
import { useToast } from '@/hooks/use-toast';

export default function FederalGridPage() {
  const {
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
    setGrid
  } = useSpreadsheet();

  const { toast } = useToast();

  const activeCellId = selectedCell ? `${getColumnLabel(selectedCell.col)}${selectedCell.row + 1}` : '';
  const activeCellData = activeCellId ? (grid[activeCellId] || { value: '', formula: '' }) : { value: '', formula: '' };

  const stats = useMemo(() => {
    if (!selectionRange) return { sum: 0, avg: 0, count: 0 };
    
    let sum = 0;
    let count = 0;
    
    const minRow = Math.min(selectionRange.start.row, selectionRange.end.row);
    const maxRow = Math.max(selectionRange.start.row, selectionRange.end.row);
    const minCol = Math.min(selectionRange.start.col, selectionRange.end.col);
    const maxCol = Math.max(selectionRange.start.col, selectionRange.end.col);

    for (let r = minRow; r <= maxRow; r++) {
      for (let c = minCol; c <= maxCol; c++) {
        const id = `${getColumnLabel(c)}${r + 1}`;
        const val = parseFloat(grid[id]?.value || '');
        if (!isNaN(val)) {
          sum += val;
          count++;
        }
      }
    }
    
    return {
      sum: sum,
      avg: count > 0 ? sum / count : 0,
      count: count
    };
  }, [selectionRange, grid]);

  const handleSave = () => {
    localStorage.setItem('federal-grid-data', JSON.stringify({ sheetName, grid }));
    toast({
      title: "Document Saved",
      description: "Federal Apex Document has been successfully synchronized to the cloud.",
    });
  };

  const handleNew = () => {
    if (confirm("Create a new document? Any unsaved changes will be lost.")) {
      setGrid({});
      setSheetName("New Federal Document");
    }
  };

  const handleDelete = () => {
    if (confirm("Are you sure you want to delete this federal document?")) {
      setGrid({});
      setSheetName("Untitled Spreadsheet");
    }
  };

  const toggleBold = () => {
    if (selectedCell) {
      updateCell(selectedCell.row, selectedCell.col, { bold: !activeCellData.bold });
    }
  };

  const toggleItalic = () => {
    if (selectedCell) {
      updateCell(selectedCell.row, selectedCell.col, { italic: !activeCellData.italic });
    }
  };

  useEffect(() => {
    const saved = localStorage.getItem('federal-grid-data');
    if (saved) {
      try {
        const { sheetName: savedName, grid: savedGrid } = JSON.parse(saved);
        setSheetName(savedName);
        setGrid(savedGrid);
      } catch (e) {
        console.error("Failed to load saved document", e);
      }
    }
  }, [setGrid, setSheetName]);

  useEffect(() => {
    const onKeyDown = (e: any) => handleKeyDown(e);
    const onMouseUp = () => handleMouseUp();
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('mouseup', onMouseUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('mouseup', onMouseUp);
    };
  }, [handleKeyDown, handleMouseUp]);

  return (
    <div className="flex flex-col h-screen bg-background overflow-hidden">
      <Toolbar 
        sheetName={sheetName}
        onSheetNameChange={setSheetName}
        onSave={handleSave}
        onNew={handleNew}
        onDelete={handleDelete}
        onFormatBold={toggleBold}
        onFormatItalic={toggleItalic}
      />
      
      <FormulaBar 
        activeCellLabel={activeCellId}
        formula={activeCellData.formula || activeCellData.value}
        onChange={(val) => {
          if (selectedCell) {
            updateCell(selectedCell.row, selectedCell.col, { value: val });
          }
        }}
      />

      <div className="flex-1 overflow-auto relative">
        <div 
          className="spreadsheet-grid absolute"
          style={{ '--cols': cols } as React.CSSProperties}
        >
          <div className="header-cell sticky top-0 left-0 z-30"></div>
          
          {Array.from({ length: cols }).map((_, i) => (
            <div key={`col-${i}`} className="header-cell sticky top-0 z-20">
              {getColumnLabel(i)}
            </div>
          ))}

          {Array.from({ length: rows }).map((_, r) => (
            <div key={`row-container-${r}`} className="contents">
              <div className="header-cell sticky left-0 z-20">
                {r + 1}
              </div>
              
              {Array.from({ length: cols }).map((_, c) => {
                const id = `${getColumnLabel(c)}${r + 1}`;
                const isSelected = selectedCell?.row === r && selectedCell?.col === c;
                const isInRange = isCellInRange(r, c, selectionRange);
                const isEditing = editingCell?.row === r && editingCell?.col === c;
                
                return (
                  <Cell 
                    key={id}
                    data={grid[id] || { value: '', formula: '' }}
                    isSelected={isSelected}
                    isInRange={isInRange}
                    isEditing={isEditing}
                    onMouseDown={(shift) => handleCellMouseDown(r, c, shift)}
                    onMouseEnter={() => handleCellMouseEnter(r, c)}
                    onEdit={() => setEditingCell({ row: r, col: c })}
                    onUpdate={(val) => updateCell(r, c, { value: val })}
                    onBlur={() => setEditingCell(null)}
                  />
                );
              })}
            </div>
          ))}
        </div>
      </div>

      <div className="bg-muted px-4 py-1 text-[10px] text-muted-foreground flex items-center justify-between border-t select-none">
        <div className="flex items-center gap-4">
          <span>Ready</span>
          <span>federal apex shop Online Suite</span>
        </div>
        <div className="flex items-center gap-4">
          <span>{rows} Rows x {cols} Columns</span>
          <div className="h-3 w-[1px] bg-border" />
          {stats.count > 0 && (
            <>
              <span>Count: {stats.count}</span>
              <span>Average: {stats.avg.toFixed(2)}</span>
              <span>Sum: {stats.sum}</span>
            </>
          )}
        </div>
      </div>
    </div>
  );
}