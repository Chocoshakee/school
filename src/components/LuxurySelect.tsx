import { ReactNode, useEffect, useRef, useState } from 'react';
import { Check, ChevronDown } from 'lucide-react';

export interface LuxurySelectOption {
  value: string;
  label: string;
  hint?: string;
}

interface LuxurySelectProps {
  value: string;
  onChange: (value: string) => void;
  options: LuxurySelectOption[];
  icon?: ReactNode;
  placeholder?: string;
  compact?: boolean;
  className?: string;
  ariaLabel?: string;
}

export function LuxurySelect({
  value,
  onChange,
  options,
  icon,
  placeholder = 'ជ្រើសរើស...',
  compact = false,
  className = '',
  ariaLabel,
}: LuxurySelectProps) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement | null>(null);

  const selected = options.find((o) => o.value === value);

  useEffect(() => {
    if (!open) return;
    const handleOutside = (e: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setOpen(false);
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleEsc);
    };
  }, [open]);

  return (
    <div ref={containerRef} className={`relative ${className}`}>
      <button
        type="button"
        aria-label={ariaLabel}
        aria-expanded={open}
        onClick={() => setOpen((prev) => !prev)}
        className={`group flex w-full items-center justify-between gap-2 rounded-xl border transition-all duration-150 ${
          compact ? 'px-2.5 py-1 text-[11px]' : 'px-3 py-2 text-xs'
        } ${
          open
            ? 'border-indigo-400 bg-white ring-2 ring-indigo-100 shadow-sm'
            : 'border-slate-200/90 bg-gradient-to-b from-white to-slate-50/80 hover:border-indigo-300 hover:bg-white shadow-2xs'
        }`}
      >
        <span className="flex items-center gap-2 min-w-0 truncate font-bold text-slate-800">
          {icon && <span className="shrink-0 text-indigo-600">{icon}</span>}
          <span className="truncate">{selected?.label || placeholder}</span>
        </span>
        <ChevronDown
          className={`h-3.5 w-3.5 shrink-0 text-slate-400 transition-transform duration-150 group-hover:text-indigo-600 ${
            open ? 'rotate-180 text-indigo-600' : ''
          }`}
        />
      </button>

      {open && (
        <div className="animate-panel-enter absolute left-0 right-0 z-50 mt-1.5 min-w-[200px] max-h-64 overflow-y-auto rounded-2xl border border-slate-200/90 bg-white/98 p-1.5 shadow-xl backdrop-blur-md">
          {options.map((opt) => {
            const isSelected = opt.value === value;
            return (
              <button
                key={opt.value}
                type="button"
                onClick={() => {
                  onChange(opt.value);
                  setOpen(false);
                }}
                className={`flex w-full items-center justify-between gap-2 rounded-xl px-3 py-2 text-left text-xs transition-colors ${
                  isSelected
                    ? 'bg-indigo-50/90 font-bold text-indigo-800'
                    : 'text-slate-700 hover:bg-slate-50 hover:text-slate-900'
                }`}
              >
                <div className="min-w-0">
                  <div className="truncate">{opt.label}</div>
                  {opt.hint && (
                    <div className="truncate text-[10px] text-slate-400">
                      {opt.hint}
                    </div>
                  )}
                </div>
                {isSelected && (
                  <Check className="h-3.5 w-3.5 shrink-0 text-indigo-600" />
                )}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
