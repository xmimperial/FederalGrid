"use client"

import { useSpreadsheet } from '@/hooks/use-spreadsheet';
import { Toolbar } from '@/components/spreadsheet/Toolbar';
import { FormulaBar } from '@/components/spreadsheet/FormulaBar';
import { Cell } from '@/components/spreadsheet/Cell';
import { ChartSection } from '@/components/spreadsheet/ChartSection';
import { getColumnLabel, isCellInRange, WorkbookState, DEFAULT_COL_WIDTH, DEFAULT_ROW_HEIGHT } from '@/lib/spreadsheet-engine';
import { useEffect, useMemo, useState, useRef, useCallback } from 'react';
import { useToast } from '@/hooks/use-toast';
import { Plus, X, LayoutGrid, Check, MessageSquarePlus, History, RotateCcw, Save } from 'lucide-react';
import { cn } from '@/lib/utils';
import {
  Menubar,
  MenubarContent,
  MenubarItem,
  MenubarMenu,
  MenubarSeparator,
  MenubarShortcut,
  MenubarTrigger,
} from "@/components/ui/menubar";
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogFooter,
} from "@/components/ui/dialog";
import { ScrollArea } from '@/components/ui/scroll-area';

interface SavedVersion {
  timestamp: number;
  name: string;
  data: WorkbookState;
}

export default function FederalGridPage() {
  const {
    workbook,
    grid,
    charts,
    rowHeights,
    colWidths,
    activeSheetName,
    sheetNames,
    rows,
    cols,
    visibleRows,
    selectedCell,
    selectionRange,
    editingCell,
    activeEditValue,
    setActiveEditValue,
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
    canUndo,
    canRedo,
    exportCSV,
    importCSV,
    addChart,
    removeChart
  } = useSpreadsheet();

  const { toast } = useToast();
  const [renamingSheet, setRenamingSheet] = useState<string | null>(null);
  const [lastSaved, setLastSaved] = useState<number | null>(null);
  const [versions, setVersions] = useState<SavedVersion[]>([]);
  const [isVersionDialogOpen, setIsVersionDialogOpen] = useState(false);
  const autosaveTimerRef = useRef<NodeJS.Timeout | null>(null);
  
  const [resizing, setResizing] = useState<{ type: 'row' | 'col'; index: number; startPos: number; startSize: number } | null>(null);

  const activeCellId = selectedCell ? `${getColumnLabel(selectedCell.col)}${selectedCell.row + 1}` : '';
  const activeCellData = activeCellId ? (grid?.[activeCellId] || { value: '', formula: '' }) : { value: '', formula: '' };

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
        const val = parseFloat(grid?.[id]?.value || '');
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

  const handleSave = useCallback((isAutosave = false) => {
    const timestamp = Date.now();
    const payload = { 
      documentName, 
      workbook,
      history,
      future,
      lastSaved: timestamp,
      versions: isAutosave ? versions : [
        { timestamp, name: `Manual Save: ${documentName}`, data: JSON.parse(JSON.stringify(workbook)) },
        ...versions.slice(0, 9)
      ]
    };

    localStorage.setItem('federal-grid-data-v2', JSON.stringify(payload));
    setLastSaved(timestamp);
    if (!isAutosave) {
      setVersions(payload.versions);
      toast({
        title: "Document Saved",
        description: "Federal Apex Document and history have been successfully synchronized.",
      });
    }
  }, [documentName, workbook, history, future, versions, toast]);

  const handleRestoreVersion = (version: SavedVersion) => {
    if (confirm(`Restore to version from ${new Date(version.timestamp).toLocaleString()}? Unsaved changes will be lost.`)) {
      setWorkbook(version.data);
      setHistory([]);
      setFuture([]);
      setIsVersionDialogOpen(false);
      toast({
        title: "Version Restored",
        description: "The document has been reverted to the selected state.",
      });
    }
  };

  const handleNew = () => {
    if (confirm("Create a new document? Any unsaved changes will be lost.")) {
      setWorkbook({ "Sheet1": { grid: {}, charts: [], rowHeights: {}, colWidths: {} } });
      setActiveSheetName("Sheet1");
      setDocumentName("New Federal Document");
      setHistory([]);
      setFuture([]);
    }
  };

  const handleDelete = () => {
    if (confirm("Are you sure you want to delete this federal document?")) {
      setWorkbook({ "Sheet1": { grid: {}, charts: [], rowHeights: {}, colWidths: {} } });
      setActiveSheetName("Sheet1");
      setDocumentName("Untitled Spreadsheet");
      setHistory([]);
      setFuture([]);
      localStorage.removeItem('federal-grid-data-v2');
    }
  };

  const handleAddNote = () => {
    if (!selectedCell) return;
    const currentNote = activeCellData.note || '';
    const newNote = prompt("Enter a comment or note for this cell:", currentNote);
    if (newNote !== null) {
      updateCell(selectedCell.row, selectedCell.col, { note: newNote });
    }
  };

  const handlePrint = () => {
    window.print();
  };

  const handleResizeStart = (e: React.MouseEvent, type: 'row' | 'col', index: number) => {
    e.preventDefault();
    e.stopPropagation();
    const startPos = type === 'row' ? e.clientY : e.clientX;
    const startSize = type === 'row' ? (rowHeights[index] || DEFAULT_ROW_HEIGHT) : (colWidths[index] || DEFAULT_COL_WIDTH);
    setResizing({ type, index, startPos, startSize });
  };

  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      if (!resizing) return;
      const currentPos = resizing.type === 'row' ? e.clientY : e.clientX;
      const diff = currentPos - resizing.startPos;
      const newSize = Math.max(20, resizing.startSize + diff);
      if (resizing.type === 'row') {
        updateRowHeight(resizing.index, newSize);
      } else {
        updateColWidth(resizing.index, newSize);
      }
    };

    const handleMouseUpGlobal = () => {
      setResizing(null);
    };

    if (resizing) {
      window.addEventListener('mousemove', handleMouseMove);
      window.addEventListener('mouseup', handleMouseUpGlobal);
    }

    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUpGlobal);
    };
  }, [resizing, updateRowHeight, updateColWidth]);

  // Debounced Autosave
  useEffect(() => {
    if (userRole === 'viewer') return;
    
    if (autosaveTimerRef.current) clearTimeout(autosaveTimerRef.current);
    
    autosaveTimerRef.current = setTimeout(() => {
      handleSave(true);
    }, 3000);

    return () => {
      if (autosaveTimerRef.current) clearTimeout(autosaveTimerRef.current);
    };
  }, [workbook, documentName, userRole, handleSave]);

  useEffect(() => {
    const saved = localStorage.getItem('federal-grid-data-v2');
    if (saved) {
      try {
        const { 
          documentName: savedName, 
          workbook: savedWorkbook, 
          history: savedHistory, 
          future: savedFuture,
          lastSaved: savedTime,
          versions: savedVersions
        } = JSON.parse(saved);
        setDocumentName(savedName || "Untitled Federal Document");
        setWorkbook(savedWorkbook || { "Sheet1": { grid: {}, charts: [], rowHeights: {}, colWidths: {} } });
        if (savedHistory) setHistory(savedHistory);
        if (savedFuture) setFuture(savedFuture);
        if (savedTime) setLastSaved(savedTime);
        if (savedVersions) setVersions(savedVersions);
      } catch (e) {
        console.error("Failed to load saved document", e);
      }
    }
  }, [setWorkbook, setDocumentName, setHistory, setFuture]);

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

  // Calculate grid template strings
  const colTemplate = useMemo(() => {
    const widths = Array.from({ length: cols }).map((_, i) => `${colWidths[i] || DEFAULT_COL_WIDTH}px`);
    return `40px ${widths.join(' ')}`;
  }, [cols, colWidths]);

  return (
    <div className="flex flex-col h-screen bg-background overflow-hidden">
      <div className="flex flex-col bg-white no-print">
        <Menubar className="border-none rounded-none h-9 px-2">
          <MenubarMenu>
            <MenubarTrigger className="text-xs h-7">File</MenubarTrigger>
            <MenubarContent>
              <MenubarItem onClick={handleNew} disabled={userRole === 'viewer'}>New <MenubarShortcut>⌘N</MenubarShortcut></MenubarItem>
              <MenubarItem onClick={() => handleSave()} disabled={userRole === 'viewer'}>Save <MenubarShortcut>⌘S</MenubarShortcut></MenubarItem>
              <MenubarSeparator />
              <MenubarItem onClick={() => setIsVersionDialogOpen(true)}>
                <History className="h-4 w-4 mr-2" /> Version History
              </MenubarItem>
              <MenubarSeparator />
              <MenubarItem onClick={handlePrint}>Print <MenubarShortcut>⌘P</MenubarShortcut></MenubarItem>
              <MenubarSeparator />
              <MenubarItem onClick={exportCSV}>Export CSV</MenubarItem>
              <MenubarSeparator />
              <MenubarItem className="text-destructive" onClick={handleDelete} disabled={userRole === 'viewer'}>Delete Document</MenubarItem>
            </MenubarContent>
          </MenubarMenu>
          <MenubarMenu>
            <MenubarTrigger className="text-xs h-7">Edit</MenubarTrigger>
            <MenubarContent>
              <MenubarItem onClick={undo} disabled={!canUndo || userRole === 'viewer'}>Undo <MenubarShortcut>⌘Z</MenubarShortcut></MenubarItem>
              <MenubarItem onClick={redo} disabled={!canRedo || userRole === 'viewer'}>Redo <MenubarShortcut>⌘Y</MenubarShortcut></MenubarItem>
              <MenubarSeparator />
              <MenubarItem onClick={handleAddNote} disabled={!selectedCell || userRole === 'viewer'}>
                <MessageSquarePlus className="h-4 w-4 mr-2" /> Add Comment / Note
              </MenubarItem>
              <MenubarSeparator />
              <MenubarItem onClick={mergeCells} disabled={userRole === 'viewer'}>Merge Selected Cells</MenubarItem>
              <MenubarItem onClick={unmergeCells} disabled={userRole === 'viewer'}>Unmerge Cell</MenubarItem>
              <MenubarSeparator />
              <MenubarItem onClick={() => selectedCell && insertRow(selectedCell.row + 1)} disabled={userRole === 'viewer'}>Insert Row Above</MenubarItem>
              <MenubarItem onClick={() => selectedCell && deleteRow(selectedCell.row + 1)} disabled={userRole === 'viewer'} className="text-destructive">Delete Selected Row</MenubarItem>
              <MenubarSeparator />
              <MenubarItem onClick={() => selectedCell && insertCol(selectedCell.col)} disabled={userRole === 'viewer'}>Insert Column Left</MenubarItem>
              <MenubarItem onClick={() => selectedCell && deleteCol(selectedCell.col)} disabled={userRole === 'viewer'} className="text-destructive">Delete Selected Column</MenubarItem>
            </MenubarContent>
          </MenubarMenu>
          <MenubarMenu>
            <MenubarTrigger className="text-xs h-7">View</MenubarTrigger>
            <MenubarContent>
              <MenubarItem onClick={() => setIsRowFrozen(!isRowFrozen)}>
                Freeze Top Row {isRowFrozen && <Check className="ml-auto h-4 w-4" />}
              </MenubarItem>
              <MenubarItem onClick={() => setIsColFrozen(!isColFrozen)}>
                Freeze First Column {isColFrozen && <Check className="ml-auto h-4 w-4" />}
              </MenubarItem>
            </MenubarContent>
          </MenubarMenu>
        </Menubar>
        
        <Toolbar 
          sheetName={documentName}
          onSheetNameChange={setDocumentName}
          onSave={() => handleSave()}
          onNew={handleNew}
          onDelete={handleDelete}
          onUndo={undo}
          onRedo={redo}
          onMerge={mergeCells}
          onUnmerge={unmergeCells}
          onExportCSV={exportCSV}
          onImportCSV={importCSV}
          onAddNote={handleAddNote}
          onAddValidation={(validation) => selectedCell && updateCell(selectedCell.row, selectedCell.col, { validation })}
          onAddConditionalRule={(rule) => {
            if (!selectedCell) return;
            const currentRules = activeCellData.conditionalRules || [];
            updateCell(selectedCell.row, selectedCell.col, { conditionalRules: [...currentRules, rule] });
          }}
          onToggleLock={() => selectedCell && updateCell(selectedCell.row, selectedCell.col, { locked: !activeCellData.locked })}
          onAddChart={addChart}
          onPrint={handlePrint}
          userRole={userRole}
          onRoleChange={setUserRole}
          isCellLocked={activeCellData.locked || false}
          onRowOp={(op) => {
            if (!selectedCell) return;
            if (op === 'insert') insertRow(selectedCell.row + 1);
            else deleteRow(selectedCell.row + 1);
          }}
          onColOp={(op) => {
            if (!selectedCell) return;
            if (op === 'insert') insertCol(selectedCell.col);
            else deleteCol(selectedCell.col);
          }}
          onSort={(dir) => {
            if (selectedCell) sortRows(selectedCell.col, dir);
          }}
          filterQuery={filterQuery}
          onFilterChange={setFilterQuery}
          canUndo={canUndo}
          canRedo={canRedo}
          onFormatBold={() => selectedCell && updateCell(selectedCell.row, selectedCell.col, { bold: !activeCellData.bold })}
          onFormatItalic={() => selectedCell && updateCell(selectedCell.row, selectedCell.col, { italic: !activeCellData.italic })}
          onFormatWrap={() => selectedCell && updateCell(selectedCell.row, selectedCell.col, { wrapText: !activeCellData.wrapText })}
          onFormatAlign={(align) => selectedCell && updateCell(selectedCell.row, selectedCell.col, { align })}
          onFormatType={(format) => selectedCell && updateCell(selectedCell.row, selectedCell.col, { format })}
          onCellTypeChange={(type, options) => selectedCell && updateCell(selectedCell.row, selectedCell.col, { type, options })}
          onColorChange={(type, color) => selectedCell && updateCell(selectedCell.row, selectedCell.col, type === 'text' ? { color } : { backgroundColor: color })}
        />
      </div>
      
      <FormulaBar 
        activeCellLabel={activeCellId}
        formula={activeEditValue}
        onChange={(val) => {
          setActiveEditValue(val);
        }}
      />

      <div className="flex-1 overflow-auto bg-[#f8f9fa] flex flex-col">
        <div className="flex-1 min-h-[400px]">
          <div 
            className="spreadsheet-grid min-w-max"
            style={{ 
              gridTemplateColumns: colTemplate,
            } as React.CSSProperties}
          >
            {/* Header Row */}
            <div className="header-cell sticky top-0 left-0 z-30 bg-[#f1f3f4]"></div>
            
            {Array.from({ length: cols }).map((_, i) => (
              <div key={`col-${i}`} className="header-cell sticky top-0 z-20 bg-[#f1f3f4] relative">
                {getColumnLabel(i)}
                <div 
                  className="absolute right-0 top-0 bottom-0 w-1 cursor-col-resize hover:bg-primary/50 transition-colors z-30"
                  onMouseDown={(e) => handleResizeStart(e, 'col', i)}
                />
              </div>
            ))}

            {/* Data Rows */}
            {visibleRows.map((r) => (
              <div key={`row-container-${r}`} className="contents">
                <div 
                  className={cn(
                    "header-cell sticky left-0 bg-[#f1f3f4] relative",
                    isRowFrozen && r === 0 ? "z-30 top-[28px]" : "z-20"
                  )}
                  style={{ height: `${rowHeights[r] || DEFAULT_ROW_HEIGHT}px` }}
                >
                  {r + 1}
                  <div 
                    className="absolute bottom-0 left-0 right-0 h-1 cursor-row-resize hover:bg-primary/50 transition-colors z-30"
                    onMouseDown={(e) => handleResizeStart(e, 'row', r)}
                  />
                </div>
                
                {Array.from({ length: cols }).map((_, c) => {
                  const id = `${getColumnLabel(c)}${r + 1}`;
                  const data = grid?.[id] || { value: '', formula: '' };
                  
                  if (data.mergedInto) return null;

                  const isSelected = selectedCell?.row === r && selectedCell?.col === c;
                  const isInRange = isCellInRange(r, c, selectionRange);
                  const isEditing = editingCell?.row === r && editingCell?.col === c;
                  
                  const isFrozenRow = isRowFrozen && r === 0;
                  const isFrozenCol = isColFrozen && c === 0;

                  return (
                    <div 
                      key={id}
                      style={{
                        gridRow: data.rowSpan ? `span ${data.rowSpan}` : undefined,
                        gridColumn: data.colSpan ? `span ${data.colSpan}` : undefined,
                        height: `${rowHeights[r] || DEFAULT_ROW_HEIGHT}px`
                      }}
                      className={cn(
                        "contents",
                        isFrozenRow && "sticky top-[28px] z-10",
                        isFrozenCol && "sticky left-[40px] z-10",
                        isFrozenRow && isFrozenCol && "z-20"
                      )}
                    >
                      <Cell 
                        data={data}
                        isSelected={isSelected}
                        isInRange={isInRange}
                        isEditing={isEditing}
                        activeEditValue={activeEditValue}
                        onEditChange={setActiveEditValue}
                        onMouseDown={(shift) => handleCellMouseDown(r, c, shift)}
                        onMouseEnter={() => handleCellMouseEnter(r, c)}
                        onEdit={() => startEditing({ row: r, col: c })}
                        onUpdate={(val) => updateCell(r, c, { value: val })}
                        onBlur={commitEdit}
                        isReadOnly={userRole === 'viewer'}
                      />
                    </div>
                  );
                })}
              </div>
            ))}
          </div>
        </div>
        
        <ChartSection charts={charts} onRemove={removeChart} />
      </div>

      <div className="bg-white border-t h-10 flex items-center px-2 gap-1 overflow-x-auto select-none no-print">
        <div className="flex items-center gap-1 border-r pr-2 mr-2">
          <Button variant="ghost" size="icon" className="h-7 w-7" onClick={addSheet} disabled={userRole === 'viewer'}>
            <Plus className="h-4 w-4" />
          </Button>
          <LayoutGrid className="h-4 w-4 text-muted-foreground ml-1" />
        </div>
        
        {sheetNames.map(name => (
          <div 
            key={name}
            onClick={() => setActiveSheetName(name)}
            onDoubleClick={() => userRole === 'editor' && setRenamingSheet(name)}
            className={cn(
              "flex items-center h-full px-4 text-xs font-medium cursor-pointer border-r border-t-2 border-t-transparent transition-all",
              activeSheetName === name ? "bg-primary/5 text-primary border-t-primary" : "hover:bg-muted text-muted-foreground"
            )}
          >
            {renamingSheet === name ? (
              <input 
                autoFocus
                className="bg-transparent border-none outline-none w-20"
                defaultValue={name}
                onBlur={(e) => {
                  renameSheet(name, e.target.value);
                  setRenamingSheet(null);
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    renameSheet(name, e.currentTarget.value);
                    setRenamingSheet(null);
                  }
                }}
              />
            ) : (
              <span>{name}</span>
            )}
            {sheetNames.length > 1 && userRole === 'editor' && (
              <X 
                className="h-3 w-3 ml-2 opacity-0 hover:opacity-100 transition-opacity" 
                onClick={(e) => {
                  e.stopPropagation();
                  removeSheet(name);
                }}
              />
            )}
          </div>
        ))}
      </div>

      <div className="bg-muted px-4 py-1 text-[10px] text-muted-foreground flex items-center justify-between border-t select-none no-print">
        <div className="flex items-center gap-4">
          <span className="flex items-center gap-1.5">
            <div className={`h-2 w-2 rounded-full ${userRole === 'editor' ? 'bg-green-500' : 'bg-amber-500'} animate-pulse`} />
            {userRole === 'editor' ? 'Full Access' : 'Read Only Mode'}
          </span>
          <span className="flex items-center gap-1">
            <Save className="h-3 w-3" />
            {lastSaved ? `Autosaved at ${new Date(lastSaved).toLocaleTimeString()}` : 'Syncing...'}
          </span>
        </div>
        <div className="flex items-center gap-4">
          <span>{rows} Rows x {cols} Columns {filterQuery && `(Filtered: ${visibleRows.length} shown)`}</span>
          <div className="h-3 w-[1px] bg-border" />
          {stats.count > 0 && (
            <div className="flex items-center gap-3 bg-white/50 px-2 py-0.5 rounded border border-border/50">
              <span className="font-semibold">Count: {stats.count}</span>
              <span className="font-semibold">Average: {stats.avg.toFixed(2)}</span>
              <span className="font-semibold">Sum: {stats.sum}</span>
            </div>
          )}
        </div>
      </div>

      <Dialog open={isVersionDialogOpen} onOpenChange={setIsVersionDialogOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <History className="h-5 w-5" /> Version History
            </DialogTitle>
            <DialogDescription>
              Recover previously saved states of your document. Snapshots are captured periodically.
            </DialogDescription>
          </DialogHeader>
          <ScrollArea className="max-h-[300px] mt-4">
            <div className="flex flex-col gap-2 p-1">
              {versions.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground text-sm">
                  No previous versions found.
                </div>
              ) : (
                versions.map((v, i) => (
                  <div key={v.timestamp} className="flex items-center justify-between p-3 rounded-lg border bg-muted/30 hover:bg-muted/50 transition-colors">
                    <div className="flex flex-col">
                      <span className="text-sm font-semibold">{v.name}</span>
                      <span className="text-[10px] text-muted-foreground">
                        {new Date(v.timestamp).toLocaleString()}
                        {i === 0 && " (Latest)"}
                      </span>
                    </div>
                    <Button variant="outline" size="sm" onClick={() => handleRestoreVersion(v)} className="h-8 gap-1">
                      <RotateCcw className="h-3 w-3" /> Restore
                    </Button>
                  </div>
                ))
              )}
            </div>
          </ScrollArea>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setIsVersionDialogOpen(false)}>Close</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
