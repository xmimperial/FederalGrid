
"use client"

import { useRef, useEffect, useMemo, useState } from 'react';
import { cn } from '@/lib/utils';
import { CellData, formatDisplayValue, getConditionalStyle, validateValue, SUPPORTED_FUNCTIONS } from '@/lib/spreadsheet-engine';
import { Checkbox } from '@/components/ui/checkbox';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { AlertCircle, Lock } from 'lucide-react';

interface CellProps {
  data: CellData;
  isSelected: boolean;
  isInRange: boolean;
  isEditing: boolean;
  initialValue?: string | null;
  onMouseDown: (shiftKey: boolean) => void;
  onMouseEnter: () => void;
  onEdit: () => void;
  onUpdate: (value: string) => void;
  onBlur: () => void;
  isReadOnly?: boolean;
}

export function Cell({
  data,
  isSelected,
  isInRange,
  isEditing,
  initialValue,
  onMouseDown,
  onMouseEnter,
  onEdit,
  onUpdate,
  onBlur,
  isReadOnly = false
}: CellProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [inputValue, setInputValue] = useState(data.formula || data.value);
  const [suggestionIndex, setSuggestionIndex] = useState(0);
  const effectivelyLocked = data.locked || isReadOnly;

  useEffect(() => {
    if (isEditing) {
      // If an initial value was provided (from direct typing), use it.
      // Otherwise use the existing formula or value.
      setInputValue(initialValue !== null && initialValue !== undefined ? initialValue : (data.formula || data.value));
    }
  }, [isEditing, initialValue, data.formula, data.value]);

  useEffect(() => {
    if (isEditing && inputRef.current && data.type !== 'checkbox' && data.type !== 'dropdown') {
      inputRef.current.focus();
      if (initialValue === null || initialValue === undefined) {
        inputRef.current.select();
      }
    }
  }, [isEditing, data.type, initialValue]);

  const filteredFunctions = useMemo(() => {
    if (!inputValue.startsWith('=')) return [];
    const searchPart = inputValue.split(/[+\-*/(,]/).pop()?.toUpperCase() || '';
    if (!searchPart) return [];
    return SUPPORTED_FUNCTIONS.filter(f => f.startsWith(searchPart) && f !== searchPart);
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
    setSuggestionIndex(0);
    if (inputRef.current) {
      inputRef.current.focus();
    }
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

    if (e.key === 'Enter' || e.key === 'Tab') {
      onUpdate(inputValue);
      onBlur();
    }
    if (e.key === 'Escape') {
      onBlur();
    }
  };

  const displayValue = useMemo(() => formatDisplayValue(data), [data]);
  const conditionalStyle = useMemo(() => getConditionalStyle(data), [data]);
  const isValid = useMemo(() => validateValue(data.value, data.validation), [data.value, data.validation]);

  const cellStyle = {
    backgroundColor: data.backgroundColor || conditionalStyle.backgroundColor || (isInRange ? undefined : 'white'),
    color: data.color || conditionalStyle.color || 'inherit',
    fontWeight: conditionalStyle.fontWeight || (data.bold ? 'bold' : 'normal')
  };

  const renderEditor = () => {
    if (effectivelyLocked) return null;

    if (data.type === 'checkbox') {
      return (
        <div className="flex items-center justify-center w-full h-full bg-white z-30">
          <Checkbox 
            checked={data.value === 'true'} 
            onCheckedChange={(checked) => {
              onUpdate(checked ? 'true' : 'false');
              onBlur();
            }}
          />
        </div>
      );
    }

    if (data.type === 'dropdown' && data.options && data.options.length > 0) {
      return (
        <div className="absolute inset-0 w-full h-full bg-white z-30">
          <Select 
            value={data.value} 
            onValueChange={(val) => {
              onUpdate(val);
              onBlur();
            }}
          >
            <SelectTrigger className="h-full border-none shadow-none focus:ring-0 px-1 py-0 rounded-none">
              <SelectValue placeholder="Select..." />
            </SelectTrigger>
            <SelectContent>
              {data.options.map(opt => (
                <SelectItem key={opt} value={opt}>{opt}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      );
    }

    return (
      <div className="absolute inset-0 z-30 bg-white">
        <input 
          ref={inputRef}
          type={data.type === 'number' ? 'number' : data.type === 'date' ? 'date' : 'text'}
          className={cn(
            "w-full h-full border-none outline-none px-1 font-normal",
            data.align === 'center' && "text-center",
            data.align === 'right' && "text-right",
          )}
          value={inputValue}
          onChange={(e) => setInputValue(e.target.value)}
          onBlur={() => {
            // Delay blur to allow suggestion click or parent event processing
            setTimeout(() => {
              onUpdate(inputValue);
              onBlur();
            }, 150);
          }}
          onKeyDown={handleKeyDown}
        />
        {filteredFunctions.length > 0 && (
          <div className="absolute top-full left-0 min-w-[120px] bg-white border shadow-lg rounded-md z-50 py-1">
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
    );
  };

  return (
    <TooltipProvider delayDuration={200}>
      <Tooltip>
        <TooltipTrigger asChild>
          <div 
            className={cn(
              "grid-cell flex items-center px-1 text-sm overflow-hidden whitespace-nowrap cursor-cell transition-all duration-75",
              isInRange && "bg-primary/5",
              isSelected && "cell-selected ring-2 ring-primary ring-inset z-20 shadow-sm",
              data.italic && "italic",
              data.align === 'center' && "justify-center text-center",
              data.align === 'right' && "justify-end text-right",
              data.align === 'left' && "justify-start text-left",
              !isValid && "border-2 border-destructive/50 ring-2 ring-destructive/20",
              data.locked && "bg-slate-50/50"
            )}
            style={cellStyle}
            onMouseDown={(e) => onMouseDown(e.shiftKey)}
            onMouseEnter={onMouseEnter}
            onDoubleClick={() => !effectivelyLocked && onEdit()}
          >
            {/* Lock Indicator */}
            {data.locked && (
              <div className="absolute top-0 left-0 p-0.5 opacity-30">
                <Lock className="h-2 w-2" />
              </div>
            )}

            {/* Note Indicator */}
            {data.note && (
              <div className="absolute top-0 right-0 w-0 h-0 border-t-[6px] border-l-[6px] border-l-transparent border-t-primary z-10" />
            )}

            {/* Validation Error Indicator */}
            {!isValid && (
              <div className="absolute bottom-0 right-0 p-0.5 z-10">
                <AlertCircle className="h-3 w-3 text-destructive" />
              </div>
            )}

            {isEditing && !effectivelyLocked ? (
              renderEditor()
            ) : (
              <span className="truncate w-full select-none">
                {data.type === 'checkbox' ? (
                  <Checkbox 
                    checked={data.value === 'true'} 
                    disabled={effectivelyLocked}
                    className={cn("pointer-events-none mx-auto block", effectivelyLocked && "opacity-50")} 
                  />
                ) : (
                  displayValue
                )}
              </span>
            )}
          </div>
        </TooltipTrigger>
        {(data.note || !isValid || data.locked) && (
          <TooltipContent className="max-w-[200px] break-words">
            {data.locked && (
              <div className="mb-2 flex items-center gap-1.5 text-amber-600 font-semibold">
                <Lock className="h-3 w-3" />
                <span className="text-[10px]">Protected Cell</span>
              </div>
            )}
            {!isValid && (
              <div className="mb-2">
                <p className="text-xs font-bold text-destructive">Invalid Input:</p>
                <p className="text-xs">Value does not meet validation rules.</p>
              </div>
            )}
            {data.note && (
              <div>
                <p className="text-xs font-semibold mb-1 text-primary">Note:</p>
                <p>{data.note}</p>
              </div>
            )}
          </TooltipContent>
        )}
      </Tooltip>
    </TooltipProvider>
  );
}
