"use client"

import { useState, useRef, useEffect } from 'react';
import { cn } from '@/lib/utils';
import { CellData } from '@/lib/spreadsheet-engine';

interface CellProps {
  data: CellData;
  isSelected: boolean;
  isEditing: boolean;
  onSelect: () => void;
  onEdit: () => void;
  onUpdate: (value: string) => void;
  onBlur: () => void;
}

export function Cell({
  data,
  isSelected,
  isEditing,
  onSelect,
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
    if (e.key === 'Enter') {
      onBlur();
    }
  };

  const displayValue = data.value;

  return (
    <div 
      className={cn(
        "grid-cell flex items-center px-1 text-sm overflow-hidden whitespace-nowrap cursor-cell",
        isSelected && "cell-selected",
        data.bold && "font-bold",
        data.italic && "italic",
      )}
      onClick={() => {
        onSelect();
        onEdit();
      }}
    >
      {isEditing ? (
        <input 
          ref={inputRef}
          className="absolute inset-0 w-full h-full border-none outline-none px-1 font-normal"
          defaultValue={data.formula || data.value}
          onBlur={(e) => {
            onUpdate(e.target.value);
            onBlur();
          }}
          onKeyDown={handleKeyDown}
        />
      ) : (
        <span className="truncate w-full">{displayValue}</span>
      )}
    </div>
  );
}
