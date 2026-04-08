"use client"

import { useRef, useEffect, useMemo } from 'react';
import { cn } from '@/lib/utils';
import { CellData, formatDisplayValue, getConditionalStyle, validateValue } from '@/lib/spreadsheet-engine';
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
  onMouseDown,
  onMouseEnter,
  onEdit,
  onUpdate,
  onBlur,
  isReadOnly = false
}: CellProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const effectivelyLocked = data.locked || isReadOnly;

  useEffect(() => {
    if (isEditing && inputRef.current && data.type !== 'checkbox' && data.type !== 'dropdown') {
      inputRef.current.focus();
      inputRef.current.select();
    }
  }, [isEditing, data.type]);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' || e.key === 'Tab') {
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
      <input 
        ref={inputRef}
        type={data.type === 'number' ? 'number' : data.type === 'date' ? 'date' : 'text'}
        className={cn(
          "absolute inset-0 w-full h-full border-none outline-none px-1 font-normal z-30 bg-white",
          data.align === 'center' && "text-center",
          data.align === 'right' && "text-right",
        )}
        defaultValue={data.formula || data.value}
        onBlur={(e) => {
          onUpdate(e.target.value);
          onBlur();
        }}
        onKeyDown={handleKeyDown}
      />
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
