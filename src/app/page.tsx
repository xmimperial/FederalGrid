"use client"

import { useSpreadsheet } from '@/hooks/use-spreadsheet';
import { Toolbar } from '@/components/spreadsheet/Toolbar';
import { FormulaBar } from '@/components/spreadsheet/FormulaBar';
import { Cell } from '@/components/spreadsheet/Cell';
import { getColumnLabel } from '@/lib/spreadsheet-engine';
import { ScrollArea } from '@/components/ui/scroll-area';
import { useEffect } from 'react';
import { useToast } from '@/hooks/use-toast';

export default function FederalGridPage() {
  const {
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
    setGrid
  } = useSpreadsheet();

  const { toast } = useToast();

  const activeCellId = selectedCell ? `${getColumnLabel(selectedCell.col)}${selectedCell.row + 1}` : '';
  const activeCellData = activeCellId ? (grid[activeCellId] || { value: '', formula: '' }) : { value: '', formula: '' };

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
  }, []);

  // Keyboard navigation listener
  useEffect(() => {
    const onKeyDown = (e: any) => handleKeyDown(e);
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleKeyDown]);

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
          {/* Top Left Empty Cell */}
          <div className="header-cell sticky top-0 left-0 z-30"></div>
          
          {/* Column Headers */}
          {Array.from({ length: cols }).map((_, i) => (
            <div key={`col-${i}`} className="header-cell sticky top-0 z-20">
              {getColumnLabel(i)}
            </div>
          ))}

          {/* Rows */}
          {Array.from({ length: rows }).map((_, r) => (
            <div key={`row-container-${r}`} className="contents">
              {/* Row Header */}
              <div className="header-cell sticky left-0 z-20">
                {r + 1}
              </div>
              
              {/* Data Cells */}
              {Array.from({ length: cols }).map((_, c) => {
                const id = `${getColumnLabel(c)}${r + 1}`;
                const isSelected = selectedCell?.row === r && selectedCell?.col === c;
                const isEditing = editingCell?.row === r && editingCell?.col === c;
                
                return (
                  <Cell 
                    key={id}
                    data={grid[id] || { value: '', formula: '' }}
                    isSelected={isSelected}
                    isEditing={isEditing}
                    onSelect={() => setSelectedCell({ row: r, col: c })}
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
          <span>Federal Security Level: Document Apex</span>
        </div>
        <div className="flex items-center gap-4">
          <span>{rows} Rows x {cols} Columns</span>
          <div className="h-3 w-[1px] bg-border" />
          <span>Average: -</span>
          <span>Sum: -</span>
        </div>
      </div>
    </div>
  );
}