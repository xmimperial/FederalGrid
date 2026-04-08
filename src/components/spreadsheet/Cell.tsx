"use client"

import { useRef, useEffect, useMemo } from 'react';
import { cn } from '@/lib/utils';
import { CellData, formatDisplayValue } from '@/lib/spreadsheet-engine';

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
  onBlur
}: CellProps) {
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isEditing && inputRef.current) {
      inputRef.current.focus();
      inputRef.current.select();
    }
  }, [isEditing]);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' || e.key === 'Tab') {
      onBlur();
    }
    if (e.key === 'Escape') {
      onBlur();
    }
  };

  const displayValue = useMemo(() => formatDisplayValue(data), [data]);

  // Conditional Formatting Logic: Highlight values > 100
  const conditionalStyles = useMemo(() => {
    const num = parseFloat(data.value);
    if (!isNaN(num) && num > 100) {
      return {
        color: '#b91c1c', // dark red
        fontWeight: '700',
        backgroundColor: '#fee2e2' // light red
      };
    }
    return {};
  }, [data.value]);

  const cellStyle = {
    backgroundColor: data.backgroundColor || conditionalStyles.backgroundColor || (isInRange ? undefined : 'white'),
    color: data.color || conditionalStyles.color || 'inherit',
    fontWeight: conditionalStyles.fontWeight || (data.bold ? 'bold' : 'normal')
  };

  return (
    <div 
      className={cn(
        "grid-cell flex items-center px-1 text-sm overflow-hidden whitespace-nowrap cursor-cell transition-all duration-75",
        isInRange && "bg-primary/5",
        isSelected && "cell-selected ring-2 ring-primary ring-inset z-20 shadow-sm",
        data.italic && "italic",
        data.align === 'center' && "justify-center text-center",
        data.align === 'right' && "justify-end text-right",
        data.align === 'left' && "justify-start text-left",
      )}
      style={cellStyle}
      onMouseDown={(e) => onMouseDown(e.shiftKey)}
      onMouseEnter={onMouseEnter}
      onDoubleClick={onEdit}
    >
      {isEditing ? (
        <input 
          ref={inputRef}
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
      ) : (
        <span className="truncate w-full select-none">{displayValue}</span>
      )}
    </div>
  );
}