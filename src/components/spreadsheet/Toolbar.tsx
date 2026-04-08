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
  Redo2
} from "lucide-react";
import { Separator } from "@/components/ui/separator";

interface ToolbarProps {
  sheetName: string;
  onSheetNameChange: (name: string) => void;
  onSave: () => void;
  onNew: () => void;
  onFormatBold: () => void;
  onFormatItalic: () => void;
  onFormatAlign: (align: 'left' | 'center' | 'right') => void;
  onDelete: () => void;
}

export function Toolbar({
  sheetName,
  onSheetNameChange,
  onSave,
  onNew,
  onFormatBold,
  onFormatItalic,
  onFormatAlign,
  onDelete
}: ToolbarProps) {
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
          <Button variant="ghost" size="sm" onClick={onNew} title="New Sheet">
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
          <Button variant="ghost" size="icon" className="h-8 w-8" title="Undo (Ctrl+Z)">
            <Undo2 className="h-4 w-4" />
          </Button>
          <Button variant="ghost" size="icon" className="h-8 w-8" title="Redo (Ctrl+Y)">
            <Redo2 className="h-4 w-4" />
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
          <Button variant="ghost" size="icon" className="h-8 w-8" title="Text Color">
            <Type className="h-4 w-4" />
          </Button>
          <Button variant="ghost" size="icon" className="h-8 w-8" title="Fill Color">
            <Palette className="h-4 w-4" />
          </Button>
        </div>

        <div className="h-4 w-[1px] bg-border mx-1" />
        
        <div className="flex-1 flex items-center gap-2 px-2 text-xs text-muted-foreground bg-white/50 rounded h-8 border border-border/50">
          <Search className="h-3.5 w-3.5" />
          <input className="bg-transparent border-none outline-none w-full" placeholder="Find in federal document archives..." />
        </div>
        
        <div className="ml-2">
          <Button variant="outline" size="sm" className="h-8 text-xs font-semibold border-primary/20 text-primary hover:bg-primary/5">
            <Download className="h-3.5 w-3.5 mr-1.5" /> Export CSV
          </Button>
        </div>
      </div>
    </div>
  );
}