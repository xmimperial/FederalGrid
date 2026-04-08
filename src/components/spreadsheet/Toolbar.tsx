"use client"

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { 
  Bold, 
  Italic, 
  Save, 
  Trash2, 
  Plus, 
  Download, 
  Search, 
  FileText,
  AlignLeft,
  AlignCenter,
  AlignRight,
  Type,
  Palette,
  Undo2,
  Redo2,
  DollarSign,
  Percent,
  Hash,
  Upload,
  Calendar,
  CheckSquare,
  ChevronDownSquare,
  ALargeSmall,
  Merge,
  Split,
  Rows,
  Columns,
  MinusCircle,
  SortAsc,
  SortDesc,
  MessageSquarePlus,
  ShieldCheck,
  Paintbrush
} from "lucide-react";
import { Separator } from "@/components/ui/separator";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuSeparator,
  DropdownMenuLabel,
} from "@/components/ui/dropdown-menu";
import { useRef } from "react";
import { CellType, ValidationRule, ConditionalRule } from "@/lib/spreadsheet-engine";

interface ToolbarProps {
  sheetName: string;
  onSheetNameChange: (name: string) => void;
  onSave: () => void;
  onNew: () => void;
  onFormatBold: () => void;
  onFormatItalic: () => void;
  onFormatAlign: (align: 'left' | 'center' | 'right') => void;
  onFormatType: (type: 'number' | 'currency' | 'percent' | 'text') => void;
  onCellTypeChange: (type: CellType, options?: string[]) => void;
  onColorChange: (type: 'text' | 'bg', color: string) => void;
  onMerge: () => void;
  onUnmerge: () => void;
  onDelete: () => void;
  onUndo: () => void;
  onRedo: () => void;
  onExportCSV: () => void;
  onImportCSV: (file: File) => void;
  onRowOp: (op: 'insert' | 'delete') => void;
  onColOp: (op: 'insert' | 'delete') => void;
  onSort: (direction: 'asc' | 'desc') => void;
  onAddNote: () => void;
  onAddValidation: (rule: ValidationRule) => void;
  onAddConditionalRule: (rule: ConditionalRule) => void;
  filterQuery: string;
  onFilterChange: (query: string) => void;
  canUndo: boolean;
  canRedo: boolean;
}

export function Toolbar({
  sheetName,
  onSheetNameChange,
  onSave,
  onNew,
  onFormatBold,
  onFormatItalic,
  onFormatAlign,
  onFormatType,
  onCellTypeChange,
  onColorChange,
  onMerge,
  onUnmerge,
  onDelete,
  onUndo,
  onRedo,
  onExportCSV,
  onImportCSV,
  onRowOp,
  onColOp,
  onSort,
  onAddNote,
  onAddValidation,
  onAddConditionalRule,
  filterQuery,
  onFilterChange,
  canUndo,
  canRedo
}: ToolbarProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  
  const colors = [
    { name: 'White', value: '#ffffff' },
    { name: 'Light Gray', value: '#f3f4f6' },
    { name: 'Yellow', value: '#fef08a' },
    { name: 'Red', value: '#fee2e2' },
    { name: 'Green', value: '#dcfce7' },
    { name: 'Blue', value: '#dbeafe' },
    { name: 'Dark Gray', value: '#374151' },
    { name: 'Black', value: '#000000' },
  ];

  const textColors = [
    { name: 'Black', value: '#000000' },
    { name: 'Red', value: '#dc2626' },
    { name: 'Green', value: '#16a34a' },
    { name: 'Blue', value: '#2563eb' },
    { name: 'White', value: '#ffffff' },
  ];

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      onImportCSV(file);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const promptValidation = () => {
    const type = prompt("Enter validation type (number, text, date, none):", "number") as any;
    if (!type || type === 'none') {
      onAddValidation({ type: 'none' });
      return;
    }
    
    let min, max;
    if (type === 'number') {
      min = prompt("Enter minimum value (optional):");
      max = prompt("Enter maximum value (optional):");
    }
    
    onAddValidation({
      type,
      min: min ? parseFloat(min) : undefined,
      max: max ? parseFloat(max) : undefined,
      allowEmpty: true
    });
  };

  const promptConditional = () => {
    const op = prompt("Enter operator (gt, lt, eq, contains):", "gt") as any;
    const val = prompt("Enter comparison value:", "100");
    const bgColor = prompt("Enter background color (hex):", "#fee2e2");
    
    if (op && val) {
      onAddConditionalRule({
        operator: op,
        value: val,
        style: { backgroundColor: bgColor || undefined, color: '#b91c1c', bold: true }
      });
    }
  };

  return (
    <div className="flex flex-col gap-1 border-b bg-white shadow-sm">
      <div className="flex items-center gap-4 px-4 py-2">
        <div className="flex items-center gap-2">
          <div className="bg-primary p-1.5 rounded-md">
            <FileText className="h-5 w-5 text-white" />
          </div>
          <span className="font-bold text-lg text-primary tracking-tight">FederalApexDocument</span>
        </div>
        <div className="h-6 w-[1px] bg-border" />
        <Input 
          value={sheetName}
          onChange={(e) => onSheetNameChange(e.target.value)}
          className="max-w-[240px] h-8 border-transparent hover:border-border focus:border-primary transition-all font-medium text-sm"
          placeholder="Untitled Spreadsheet"
        />
        <div className="ml-auto flex items-center gap-1">
          <input 
            type="file" 
            ref={fileInputRef} 
            onChange={handleFileChange} 
            accept=".csv" 
            className="hidden" 
          />
          <Button variant="ghost" size="sm" onClick={() => fileInputRef.current?.click()} title="Import CSV">
            <Upload className="h-4 w-4 mr-1 text-primary" /> Import
          </Button>
          <Button variant="ghost" size="sm" onClick={onNew} title="New Document">
            <Plus className="h-4 w-4 mr-1 text-primary" /> New
          </Button>
          <Button variant="ghost" size="sm" onClick={onSave} title="Save Document">
            <Save className="h-4 w-4 mr-1 text-primary" /> Save
          </Button>
          <Button variant="ghost" size="sm" onClick={onDelete} title="Delete Sheet" className="text-destructive hover:bg-destructive/10">
            <Trash2 className="h-4 w-4" />
          </Button>
        </div>
      </div>
      
      <Separator />

      <div className="flex items-center gap-1 px-4 py-1.5 overflow-x-auto bg-muted/20">
        <div className="flex items-center gap-0.5">
          <Button variant="ghost" size="icon" className="h-8 w-8" onClick={onUndo} disabled={!canUndo} title="Undo (Ctrl+Z)">
            <Undo2 className="h-4 w-4" />
          </Button>
          <Button variant="ghost" size="icon" className="h-8 w-8" onClick={onRedo} disabled={!canRedo} title="Redo (Ctrl+Y)">
            <Redo2 className="h-4 w-4" />
          </Button>
        </div>
        
        <div className="h-4 w-[1px] bg-border mx-1" />

        <div className="flex items-center gap-0.5">
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="icon" className="h-8 w-8" title="Row Operations">
                <Rows className="h-4 w-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start">
              <DropdownMenuLabel className="text-[10px] uppercase tracking-wider text-muted-foreground">Rows</DropdownMenuLabel>
              <DropdownMenuItem onClick={() => onRowOp('insert')}>
                <Plus className="h-4 w-4 mr-2" /> Insert Row Above
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => onRowOp('delete')} className="text-destructive">
                <MinusCircle className="h-4 w-4 mr-2" /> Delete Row
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>

          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="icon" className="h-8 w-8" title="Column Operations">
                <Columns className="h-4 w-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start">
              <DropdownMenuLabel className="text-[10px] uppercase tracking-wider text-muted-foreground">Columns</DropdownMenuLabel>
              <DropdownMenuItem onClick={() => onColOp('insert')}>
                <Plus className="h-4 w-4 mr-2" /> Insert Column Left
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => onColOp('delete')} className="text-destructive">
                <MinusCircle className="h-4 w-4 mr-2" /> Delete Column
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
        
        <div className="h-4 w-[1px] bg-border mx-1" />

        <div className="flex items-center gap-0.5">
          <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => onSort('asc')} title="Sort Ascending">
            <SortAsc className="h-4 w-4" />
          </Button>
          <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => onSort('desc')} title="Sort Descending">
            <SortDesc className="h-4 w-4" />
          </Button>
        </div>

        <div className="h-4 w-[1px] bg-border mx-1" />
        
        <div className="flex items-center gap-0.5">
          <Button variant="ghost" size="icon" className="h-8 w-8" onClick={onFormatBold} title="Bold (Ctrl+B)">
            <Bold className="h-4 w-4" />
          </Button>
          <Button variant="ghost" size="icon" className="h-8 w-8" onClick={onFormatItalic} title="Italic (Ctrl+I)">
            <Italic className="h-4 w-4" />
          </Button>
        </div>

        <div className="h-4 w-[1px] bg-border mx-1" />

        <div className="flex items-center gap-0.5">
          <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => onFormatAlign('left')} title="Align Left">
            <AlignLeft className="h-4 w-4" />
          </Button>
          <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => onFormatAlign('center')} title="Align Center">
            <AlignCenter className="h-4 w-4" />
          </Button>
          <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => onFormatAlign('right')} title="Align Right">
            <AlignRight className="h-4 w-4" />
          </Button>
        </div>

        <div className="h-4 w-[1px] bg-border mx-1" />

        <div className="flex items-center gap-0.5">
          <Button variant="ghost" size="icon" className="h-8 w-8" onClick={onMerge} title="Merge Selected Cells">
            <Merge className="h-4 w-4" />
          </Button>
          <Button variant="ghost" size="icon" className="h-8 w-8" onClick={onUnmerge} title="Unmerge Cell">
            <Split className="h-4 w-4" />
          </Button>
        </div>

        <div className="h-4 w-[1px] bg-border mx-1" />

        <div className="flex items-center gap-0.5">
          <Button variant="ghost" size="icon" className="h-8 w-8" onClick={onAddNote} title="Add Comment / Note">
            <MessageSquarePlus className="h-4 w-4" />
          </Button>
          <Button variant="ghost" size="icon" className="h-8 w-8" onClick={promptValidation} title="Data Validation">
            <ShieldCheck className="h-4 w-4" />
          </Button>
          <Button variant="ghost" size="icon" className="h-8 w-8" onClick={promptConditional} title="Conditional Formatting">
            <Paintbrush className="h-4 w-4" />
          </Button>
        </div>

        <div className="h-4 w-[1px] bg-border mx-1" />

        <div className="flex items-center gap-0.5">
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="icon" className="h-8 w-8" title="Cell Type">
                <ALargeSmall className="h-4 w-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start">
              <DropdownMenuLabel className="text-[10px] uppercase tracking-wider text-muted-foreground">Selection Type</DropdownMenuLabel>
              <DropdownMenuItem onClick={() => onCellTypeChange('text')}>
                <ALargeSmall className="h-4 w-4 mr-2" /> Text
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => onCellTypeChange('number')}>
                <Hash className="h-4 w-4 mr-2" /> Number
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => onCellTypeChange('date')}>
                <Calendar className="h-4 w-4 mr-2" /> Date
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => onCellTypeChange('checkbox')}>
                <CheckSquare className="h-4 w-4 mr-2" /> Checkbox
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={() => {
                const opts = prompt("Enter dropdown options (comma separated):", "Option 1, Option 2, Option 3");
                if (opts) onCellTypeChange('dropdown', opts.split(',').map(s => s.trim()));
              }}>
                <ChevronDownSquare className="h-4 w-4 mr-2" /> Dropdown
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>

          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="icon" className="h-8 w-8" title="Text Color">
                <Type className="h-4 w-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start">
              <div className="grid grid-cols-4 gap-1 p-2">
                {textColors.map(c => (
                  <button
                    key={c.value}
                    className="h-6 w-6 rounded border border-border"
                    style={{ backgroundColor: c.value }}
                    onClick={() => onColorChange('text', c.value)}
                    title={c.name}
                  />
                ))}
              </div>
            </DropdownMenuContent>
          </DropdownMenu>

          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="icon" className="h-8 w-8" title="Fill Color">
                <Palette className="h-4 w-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start">
              <div className="grid grid-cols-4 gap-1 p-2">
                {colors.map(c => (
                  <button
                    key={c.value}
                    className="h-6 w-6 rounded border border-border"
                    style={{ backgroundColor: c.value }}
                    onClick={() => onColorChange('bg', c.value)}
                    title={c.name}
                  />
                ))}
              </div>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>

        <div className="h-4 w-[1px] bg-border mx-1" />

        <div className="flex items-center gap-0.5">
          <Button variant="ghost" size="sm" className="h-8 px-2 text-xs" onClick={() => onFormatType('currency')} title="Currency">
            <DollarSign className="h-3.5 w-3.5 mr-1" /> $
          </Button>
          <Button variant="ghost" size="sm" className="h-8 px-2 text-xs" onClick={() => onFormatType('percent')} title="Percent">
            <Percent className="h-3.5 w-3.5 mr-1" /> %
          </Button>
          <Button variant="ghost" size="sm" className="h-8 px-2 text-xs" onClick={() => onFormatType('number')} title="Number">
            <Hash className="h-3.5 w-3.5 mr-1" /> 123
          </Button>
        </div>

        <div className="h-4 w-[1px] bg-border mx-1" />
        
        <div className="flex-1 flex items-center gap-2 px-2 text-xs text-muted-foreground bg-white/50 rounded h-8 border border-border/50">
          <Search className="h-3.5 w-3.5" />
          <input 
            className="bg-transparent border-none outline-none w-full" 
            placeholder="Filter data..." 
            value={filterQuery}
            onChange={(e) => onFilterChange(e.target.value)}
          />
        </div>
        
        <div className="ml-2">
          <Button 
            variant="outline" 
            size="sm" 
            className="h-8 text-xs font-semibold border-primary/20 text-primary hover:bg-primary/5"
            onClick={onExportCSV}
          >
            <Download className="h-3.5 w-3.5 mr-1.5" /> Export CSV
          </Button>
        </div>
      </div>
    </div>
  );
}
