"use client"

import { Input } from "@/components/ui/input";
import { FunctionSquare } from "lucide-react";
import { useMemo, useState, useEffect } from "react";
import { SUPPORTED_FUNCTIONS } from "@/lib/spreadsheet-engine";
import { cn } from "@/lib/utils";

interface FormulaBarProps {
  activeCellLabel: string;
  formula: string;
  onChange: (value: string) => void;
}

export function FormulaBar({ activeCellLabel, formula, onChange }: FormulaBarProps) {
  const [inputValue, setInputValue] = useState(formula);
  const [suggestionIndex, setSuggestionIndex] = useState(0);

  useEffect(() => {
    setInputValue(formula);
  }, [formula]);

  const filteredFunctions = useMemo(() => {
    if (!inputValue.startsWith('=')) return [];
    const lastPart = inputValue.split(/[+\-*/(,]/).pop()?.toUpperCase() || '';
    if (!lastPart) return [];
    return SUPPORTED_FUNCTIONS.filter(f => f.startsWith(lastPart) && f !== lastPart);
  }, [inputValue]);

  const handleSelectSuggestion = (func: string) => {
    const lastOpIdx = Math.max(
      inputValue.lastIndexOf('+'),
      inputValue.lastIndexOf('-'),
      inputValue.lastIndexOf('*'),
      inputValue.lastIndexOf('/'),
      inputValue.lastIndexOf('('),
      inputValue.lastIndexOf(','),
      inputValue.lastIndexOf('=')
    );
    const newVal = inputValue.substring(0, lastOpIdx + 1) + func + '(';
    setInputValue(newVal);
    onChange(newVal);
    setSuggestionIndex(0);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (filteredFunctions.length > 0) {
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        setSuggestionIndex(prev => (prev + 1) % filteredFunctions.length);
        return;
      }
      if (e.key === 'ArrowUp') {
        e.preventDefault();
        setSuggestionIndex(prev => (prev - 1 + filteredFunctions.length) % filteredFunctions.length);
        return;
      }
      if (e.key === 'Enter' || e.key === 'Tab') {
        e.preventDefault();
        handleSelectSuggestion(filteredFunctions[suggestionIndex]);
        return;
      }
    }
  };

  return (
    <div className="flex items-center gap-2 border-b bg-white p-1.5 px-3 relative">
      <div className="bg-muted px-2 py-0.5 rounded text-xs font-mono font-bold border min-w-[40px] text-center">
        {activeCellLabel}
      </div>
      <div className="text-muted-foreground">
        <FunctionSquare className="h-4 w-4" />
      </div>
      <div className="flex-1 relative">
        <Input 
          value={inputValue}
          onChange={(e) => {
            setInputValue(e.target.value);
            onChange(e.target.value);
          }}
          onKeyDown={handleKeyDown}
          className="h-7 text-sm font-mono border-none focus-visible:ring-0 shadow-none bg-transparent"
          placeholder="Enter text or formula (e.g., =SUM(A1:B5))"
        />
        {filteredFunctions.length > 0 && (
          <div className="absolute top-full left-0 min-w-[150px] bg-white border shadow-lg rounded-md z-50 py-1 mt-1">
            {filteredFunctions.map((func, idx) => (
              <div
                key={func}
                className={cn(
                  "px-3 py-1.5 text-xs cursor-pointer flex items-center justify-between",
                  idx === suggestionIndex ? "bg-primary text-primary-foreground" : "hover:bg-muted"
                )}
                onClick={() => handleSelectSuggestion(func)}
              >
                <span className="font-mono font-bold">{func}</span>
                <span className="text-[10px] opacity-70 ml-2">Function</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
