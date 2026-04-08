"use client"

import { useRef, useEffect } from 'react';
import { cn } from '@/lib/utils';
import { CellData } from '@/lib/spreadsheet-engine';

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
      // Only select if it's a "normal" edit, 
      // but standard behavior is to select all on start
      inputRef.current.select();
    }
  }, [isEditing]);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' || e.key === 'Tab') {
      // Propagation is handled by hook
      onBlur();
    }
    if (e.key === 'Escape') {
      onBlur();
    }
  };

  return (
    <div 
      className={cn(
        "grid-cell flex items-center px-1 text-sm overflow-hidden whitespace-nowrap cursor-cell transition-all duration-75",
        isInRange && "bg-primary/5",
        isSelected && "cell-selected ring-2 ring-primary ring-inset z-20 shadow-sm",
        data.bold && "font-bold",
        data.italic && "italic",
      )}
      onMouseDown={(e) => onMouseDown(e.shiftKey)}
      onMouseEnter={onMouseEnter}
      onDoubleClick={onEdit}
    >
      {isEditing ? (
        <input 
          ref={inputRef}
          className="absolute inset-0 w-full h-full border-none outline-none px-1 font-normal z-30 bg-white"
          defaultValue={data.formula || data.value}
          onBlur={(e) => {
            onUpdate(e.target.value);
            onBlur();
          }}
          onKeyDown={handleKeyDown}
        />
      ) : (
        <span className="truncate w-full select-none">{data.value}</span>
      )}
    </div>
  );
}
