"use client"

import { Input } from "@/components/ui/input";
import { FunctionSquare } from "lucide-react";

interface FormulaBarProps {
  activeCellLabel: string;
  formula: string;
  onChange: (value: string) => void;
}

export function FormulaBar({ activeCellLabel, formula, onChange }: FormulaBarProps) {
  return (
    <div className="flex items-center gap-2 border-b bg-white p-1.5 px-3">
      <div className="bg-muted px-2 py-0.5 rounded text-xs font-mono font-bold border min-w-[40px] text-center">
        {activeCellLabel}
      </div>
      <div className="text-muted-foreground">
        <FunctionSquare className="h-4 w-4" />
      </div>
      <div className="flex-1">
        <Input 
          value={formula}
          onChange={(e) => onChange(e.target.value)}
          className="h-7 text-sm font-mono border-none focus-visible:ring-0 shadow-none bg-transparent"
          placeholder="Enter text or formula (e.g., =SUM(A1:B5))"
        />
      </div>
    </div>
  );
}