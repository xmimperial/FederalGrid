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
  Paintbrush,
  Lock,
  Unlock,
  Eye,
  PenTool,
  BarChart3,
  LineChart,
  PieChart,
  AreaChart as AreaChartIcon,
  ScatterChart,
  Printer,
  HelpCircle,
  Command,
  FunctionSquare,
  WrapText
} from "lucide-react";
import { Separator } from "@/components/ui/separator";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuSeparator,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
} from "@/components/ui/dropdown-menu";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { useRef, useState } from "react";
import { CellType, ValidationRule, ConditionalRule, ChartType } from "@/lib/spreadsheet-engine";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";

interface ToolbarProps {
  sheetName: string;
  onSheetNameChange: (name: string) => void;
  onSave: () => void;
  onNew: () => void;
  onFormatBold: () => void;
  onFormatItalic: () => void;
  onFormatWrap: () => void;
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
  onToggleLock: () => void;
  onAddChart: (type: ChartType, title: string) => void;
  onPrint: () => void;
  userRole: 'editor' | 'viewer';
  onRoleChange: (role: 'editor' | 'viewer') => void;
  isCellLocked: boolean;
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
  onFormatWrap,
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
  onToggleLock,
  onAddChart,
  onPrint,
  userRole,
  onRoleChange,
  isCellLocked,
  filterQuery,
  onFilterChange,
  canUndo,
  canRedo
}: ToolbarProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const isViewer = userRole === 'viewer';
  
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
    <div className="flex flex-col gap-1 border-b bg-white shadow-sm no-print">
      <div className="flex items-center gap-4 px-4 py-2">
        <div className="flex items-center gap-2">
          <div className="bg-primary p-1.5 rounded-md">
            <FileText className="h-5 w-5 text-white" />
          </div>
          <span className="font-bold text-lg text-primary tracking-tight">FederalApexDocument</span>
        </div>
        <div className="h-6 w-[1px] bg-border mx-2" />
        <Input 
          value={sheetName}
          onChange={(e) => onSheetNameChange(e.target.value)}
          disabled={isViewer}
          className="max-w-[240px] h-8 border-transparent hover:border-border focus:border-primary transition-all font-medium text-sm"
          placeholder="Untitled Spreadsheet"
        />
        
        <div className="flex items-center gap-2 ml-4">
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" size="sm" className="h-8 text-xs font-semibold gap-2">
                {userRole === 'editor' ? <PenTool className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                Role: {userRole.charAt(0).toUpperCase() + userRole.slice(1)}
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent>
              <DropdownMenuLabel>Permissions</DropdownMenuLabel>
              <DropdownMenuSeparator />
              <DropdownMenuRadioGroup value={userRole} onValueChange={(v) => onRoleChange(v as any)}>
                <DropdownMenuRadioItem value="editor">Editor (Full Access)</DropdownMenuRadioItem>
                <DropdownMenuRadioItem value="viewer">Viewer (Read Only)</DropdownMenuRadioItem>
              </DropdownMenuRadioGroup>
            </DropdownMenuContent>
          </DropdownMenu>
          {isViewer && <Badge variant="secondary" className="bg-amber-100 text-amber-700 hover:bg-amber-100 border-amber-200">Read Only Mode</Badge>}
        </div>

        <div className="ml-auto flex items-center gap-1">
          <input 
            type="file" 
            ref={fileInputRef} 
            onChange={handleFileChange} 
            accept=".csv" 
            className="hidden" 
          />
          <Dialog>
            <DialogTrigger asChild>
              <Button variant="ghost" size="sm" title="Help & Guides">
                <HelpCircle className="h-4 w-4 mr-1 text-primary" /> Help
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-2xl">
              <DialogHeader>
                <DialogTitle className="flex items-center gap-2">
                  <HelpCircle className="h-5 w-5 text-primary" /> Apex Document Suite Help Center
                </DialogTitle>
                <DialogDescription>
                  Reference guide for formulas, keyboard shortcuts, and document management.
                </DialogDescription>
              </DialogHeader>
              <ScrollArea className="max-h-[60vh] pr-4">
                <div className="space-y-6 py-4">
                  <section>
                    <h3 className="text-sm font-bold flex items-center gap-2 mb-3 text-primary">
                      <FunctionSquare className="h-4 w-4" /> Supported Formulas
                    </h3>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {[
                        { name: "SUM(range)", desc: "Calculates the total of a numeric range. e.g., =SUM(A1:A10)" },
                        { name: "AVG(range)", desc: "Calculates the average of a numeric range. e.g., =AVG(B1:B5)" },
                        { name: "MIN/MAX(range)", desc: "Finds the smallest or largest value in a range." },
                        { name: "COUNT(range)", desc: "Counts the number of cells in a range." },
                        { name: "ROUND(val, digits)", desc: "Rounds a value to specified decimal places." },
                        { name: "IF(cond, true, false)", desc: "Logical test. e.g., =IF(A1>10, \"High\", \"Low\")" },
                      ].map((f) => (
                        <div key={f.name} className="p-2 border rounded bg-muted/30">
                          <code className="text-xs font-bold text-primary">{f.name}</code>
                          <p className="text-[11px] text-muted-foreground mt-1">{f.desc}</p>
                        </div>
                      ))}
                    </div>
                  </section>

                  <section>
                    <h3 className="text-sm font-bold flex items-center gap-2 mb-3 text-primary">
                      <Command className="h-4 w-4" /> Keyboard Shortcuts
                    </h3>
                    <div className="space-y-2">
                      {[
                        { key: "Ctrl + C / V", desc: "Copy and Paste selected cells or ranges." },
                        { key: "Ctrl + Z / Y", desc: "Undo and Redo your last actions." },
                        { key: "Ctrl + Arrows", desc: "Jump to the edge of data regions." },
                        { key: "Shift + Arrows", desc: "Extend selection across multiple cells." },
                        { key: "Ctrl + Shift + +", desc: "Insert a new row at current position." },
                        { key: "Ctrl + -", desc: "Delete the currently selected row." },
                        { key: "Enter", desc: "Edit selected cell (Editor mode only)." },
                        { key: "Tab", desc: "Move selection right (Shift+Tab to move left)." },
                        { key: "Esc", desc: "Cancel cell editing or clear selection." },
                      ].map((s) => (
                        <div key={s.key} className="flex items-center justify-between text-xs py-1.5 border-b border-dashed">
                          <kbd className="px-2 py-0.5 bg-muted rounded border font-mono font-bold text-[10px]">{s.key}</kbd>
                          <span className="text-muted-foreground">{s.desc}</span>
                        </div>
                      ))}
                    </div>
                  </section>

                  <section>
                    <h3 className="text-sm font-bold mb-2 text-primary">Sheet Features</h3>
                    <ul className="text-xs space-y-2 text-muted-foreground list-disc pl-4">
                      <li><strong>Conditional Formatting:</strong> Set rules to highlight data automatically based on values.</li>
                      <li><strong>Data Validation:</strong> Restrict input to numbers, text, or dates to prevent errors.</li>
                      <li><strong>Cell Locking:</strong> Protect critical formulas or data from accidental edits.</li>
                      <li><strong>Wrap Text:</strong> Allow cell content to flow onto multiple lines.</li>
                      <li><strong>Autosave:</strong> Your work is automatically saved and versions are tracked in history.</li>
                    </ul>
                  </section>
                </div>
              </ScrollArea>
            </DialogContent>
          </Dialog>
          <Button variant="ghost" size="sm" onClick={onPrint} title="Print Document">
            <Printer className="h-4 w-4 mr-1 text-primary" /> Print
          </Button>
          {!isViewer && (
            <>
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
            </>
          )}
        </div>
      </div>
      
      <Separator />

      <div className="flex items-center gap-1 px-4 py-1.5 overflow-x-auto bg-muted/20">
        <div className="flex items-center gap-0.5">
          <Button variant="ghost" size="icon" className="h-8 w-8" onClick={onUndo} disabled={!canUndo || isViewer} title="Undo (Ctrl+Z)">
            <Undo2 className="h-4 w-4" />
          </Button>
          <Button variant="ghost" size="icon" className="h-8 w-8" onClick={onRedo} disabled={!canRedo || isViewer} title="Redo (Ctrl+Y)">
            <Redo2 className="h-4 w-4" />
          </Button>
        </div>
        
        <div className="h-4 w-[1px] bg-border mx-1" />

        <div className="flex items-center gap-0.5">
          <DropdownMenu>
            <DropdownMenuTrigger asChild disabled={isViewer}>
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
            <DropdownMenuTrigger asChild disabled={isViewer}>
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
          <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => onSort('asc')} disabled={isViewer} title="Sort Ascending">
            <SortAsc className="h-4 w-4" />
          </Button>
          <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => onSort('desc')} disabled={isViewer} title="Sort Descending">
            <SortDesc className="h-4 w-4" />
          </Button>
        </div>

        <div className="h-4 w-[1px] bg-border mx-1" />
        
        <div className="flex items-center gap-0.5">
          <Button variant="ghost" size="icon" className="h-8 w-8" onClick={onFormatBold} disabled={isViewer} title="Bold (Ctrl+B)">
            <Bold className="h-4 w-4" />
          </Button>
          <Button variant="ghost" size="icon" className="h-8 w-8" onClick={onFormatItalic} disabled={isViewer} title="Italic (Ctrl+I)">
            <Italic className="h-4 w-4" />
          </Button>
          <Button variant="ghost" size="icon" className="h-8 w-8" onClick={onFormatWrap} disabled={isViewer} title="Wrap Text">
            <WrapText className="h-4 w-4" />
          </Button>
        </div>

        <div className="h-4 w-[1px] bg-border mx-1" />

        <div className="flex items-center gap-0.5">
          <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => onFormatAlign('left')} disabled={isViewer} title="Align Left">
            <AlignLeft className="h-4 w-4" />
          </Button>
          <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => onFormatAlign('center')} disabled={isViewer} title="Align Center">
            <AlignCenter className="h-4 w-4" />
          </Button>
          <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => onFormatAlign('right')} disabled={isViewer} title="Align Right">
            <AlignRight className="h-4 w-4" />
          </Button>
        </div>

        <div className="h-4 w-[1px] bg-border mx-1" />

        <div className="flex items-center gap-0.5">
          <Button variant="ghost" size="icon" className="h-8 w-8" onClick={onMerge} disabled={isViewer} title="Merge Selected Cells">
            <Merge className="h-4 w-4" />
          </Button>
          <Button variant="ghost" size="icon" className="h-8 w-8" onClick={onUnmerge} disabled={isViewer} title="Unmerge Cell">
            <Split className="h-4 w-4" />
          </Button>
        </div>

        <div className="h-4 w-[1px] bg-border mx-1" />

        <div className="flex items-center gap-0.5">
          <DropdownMenu>
            <DropdownMenuTrigger asChild disabled={isViewer}>
              <Button variant="ghost" size="icon" className="h-8 w-8" title="Charts">
                <BarChart3 className="h-4 w-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start">
              <DropdownMenuLabel className="text-[10px] uppercase tracking-wider text-muted-foreground">Insert Chart</DropdownMenuLabel>
              <DropdownMenuItem onClick={() => {
                const title = prompt("Enter chart title:", "Data Visualization");
                if (title) onAddChart('bar', title);
              }}>
                <BarChart3 className="h-4 w-4 mr-2" /> Bar Chart
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => {
                const title = prompt("Enter chart title:", "Trend Analysis");
                if (title) onAddChart('line', title);
              }}>
                <LineChart className="h-4 w-4 mr-2" /> Line Chart
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => {
                const title = prompt("Enter chart title:", "Area Profile");
                if (title) onAddChart('area', title);
              }}>
                <AreaChartIcon className="h-4 w-4 mr-2" /> Area Chart
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => {
                const title = prompt("Enter chart title:", "Distribution");
                if (title) onAddChart('pie', title);
              }}>
                <PieChart className="h-4 w-4 mr-2" /> Pie Chart
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => {
                const title = prompt("Enter chart title:", "Correlation");
                if (title) onAddChart('scatter', title);
              }}>
                <ScatterChart className="h-4 w-4 mr-2" /> Scatter Chart
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>

          <Button variant="ghost" size="icon" className="h-8 w-8" onClick={onAddNote} disabled={isViewer} title="Add Comment / Note">
            <MessageSquarePlus className="h-4 w-4" />
          </Button>
          <Button variant="ghost" size="icon" className="h-8 w-8" onClick={promptValidation} disabled={isViewer} title="Data Validation">
            <ShieldCheck className="h-4 w-4" />
          </Button>
          <Button variant="ghost" size="icon" className="h-8 w-8" onClick={promptConditional} disabled={isViewer} title="Conditional Formatting">
            <Paintbrush className="h-4 w-4" />
          </Button>
          <Button 
            variant="ghost" 
            size="icon" 
            className={`h-8 w-8 ${isCellLocked ? 'text-amber-600 bg-amber-50' : ''}`} 
            onClick={onToggleLock} 
            disabled={isViewer} 
            title={isCellLocked ? "Unlock Cell" : "Lock Cell (Editor Only)"}
          >
            {isCellLocked ? <Lock className="h-4 w-4" /> : <Unlock className="h-4 w-4" />}
          </Button>
        </div>

        <div className="h-4 w-[1px] bg-border mx-1" />

        <div className="flex items-center gap-0.5">
          <DropdownMenu>
            <DropdownMenuTrigger asChild disabled={isViewer}>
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
            <DropdownMenuTrigger asChild disabled={isViewer}>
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
            <DropdownMenuTrigger asChild disabled={isViewer}>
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
          <Button variant="ghost" size="sm" className="h-8 px-2 text-xs" onClick={() => onFormatType('currency')} disabled={isViewer} title="Currency">
            <DollarSign className="h-3.5 w-3.5 mr-1" /> $
          </Button>
          <Button variant="ghost" size="sm" className="h-8 px-2 text-xs" onClick={() => onFormatType('percent')} disabled={isViewer} title="Percent">
            <Percent className="h-3.5 w-3.5 mr-1" /> %
          </Button>
          <Button variant="ghost" size="sm" className="h-8 px-2 text-xs" onClick={() => onFormatType('number')} disabled={isViewer} title="Number">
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
