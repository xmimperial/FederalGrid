"use client"

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Bold, Italic, Save, Trash2, Plus, Download, Search, FileText } from "lucide-react";
import { Separator } from "@/components/ui/separator";

interface ToolbarProps {
  sheetName: string;
  onSheetNameChange: (name: string) => void;
  onSave: () => void;
  onNew: () => void;
  onFormatBold: () => void;
  onFormatItalic: () => void;
  onDelete: () => void;
}

export function Toolbar({
  sheetName,
  onSheetNameChange,
  onSave,
  onNew,
  onFormatBold,
  onFormatItalic,
  onDelete
}: ToolbarProps) {
  return (
    <div className="flex flex-col gap-2 border-b bg-white p-2 shadow-sm">
      <div className="flex items-center gap-4 px-2">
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
          className="max-w-[300px] h-8 border-transparent hover:border-border focus:border-primary transition-all font-medium text-sm"
          placeholder="Untitled Spreadsheet"
        />
        <div className="ml-auto flex items-center gap-1">
          <Button variant="ghost" size="sm" onClick={onNew} title="New Sheet">
            <Plus className="h-4 w-4 mr-1" /> New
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

      <div className="flex items-center gap-1 px-2 py-0.5 overflow-x-auto">
        <Button variant="ghost" size="icon" className="h-8 w-8" onClick={onFormatBold} title="Bold (Ctrl+B)">
          <Bold className="h-4 w-4" />
        </Button>
        <Button variant="ghost" size="icon" className="h-8 w-8" onClick={onFormatItalic} title="Italic (Ctrl+I)">
          <Italic className="h-4 w-4" />
        </Button>
        <div className="h-4 w-[1px] bg-border mx-1" />
        <div className="flex items-center gap-2 px-2 text-xs text-muted-foreground font-medium">
          <Search className="h-3 w-3" />
          Find in federal documents...
        </div>
        <div className="ml-auto">
          <Button variant="outline" size="sm" className="h-8 text-xs font-semibold border-primary/20 text-primary hover:bg-primary/5">
            <Download className="h-3 w-3 mr-1" /> Export CSV
          </Button>
        </div>
      </div>
    </div>
  );
}