import {
  autoUpdate,
  flip,
  offset,
  shift,
  size,
  useFloating,
} from '@floating-ui/react-dom';
import { Check, ChevronDown } from 'lucide-react';
import {
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
  type KeyboardEvent,
} from 'react';
import { createPortal } from 'react-dom';

export interface CustomSelectOption {
  value: string;
  label: string;
  /** Optional non-selectable group heading shown above consecutive options sharing this label */
  group?: string;
}

interface CustomSelectProps {
  value: string;
  onChange: (value: string) => void;
  options: readonly CustomSelectOption[];
  ariaLabel: string;
  className?: string;
  /** Default 'h-11' for Archive filter bar, use 'h-10' for Transcript toolbar */
  heightClass?: string;
}

const VIEWPORT_PADDING = 8;
const MENU_GAP = 4;
const PREFERRED_MAX_HEIGHT = 280;

/**
 * Lightweight RTL-aware accessible select control powered by @floating-ui/react-dom
 * for collision-free positioning (flip, shift, size, autoUpdate). Renders its listbox
 * in a body portal inheriting the trigger's nearest `data-shiur-theme` and direction.
 */
export function CustomSelect({
  value,
  onChange,
  options,
  ariaLabel,
  className = '',
  heightClass = 'h-11',
}: CustomSelectProps) {
  const triggerId = useId();
  const listboxId = useId();
  const triggerElRef = useRef<HTMLButtonElement | null>(null);
  const menuElRef = useRef<HTMLDivElement | null>(null);
  const optionRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const typeBufferRef = useRef('');
  const typeTimerRef = useRef<number | null>(null);

  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const [themeAttr, setThemeAttr] = useState<string | null>(null);
  const [dirAttr, setDirAttr] = useState<'rtl' | 'ltr'>('rtl');

  const selectedIndex = options.findIndex((opt) => opt.value === value);
  const selectedOption = selectedIndex >= 0 ? options[selectedIndex] : options[0];

  const { refs, floatingStyles, isPositioned } = useFloating({
    open,
    placement: 'bottom-start',
    strategy: 'fixed',
    whileElementsMounted: autoUpdate,
    middleware: [
      offset(MENU_GAP),
      flip({
        padding: VIEWPORT_PADDING,
        crossAxis: true,
        fallbackPlacements: ['bottom-end', 'top-start', 'top-end'],
      }),
      shift({
        padding: VIEWPORT_PADDING,
      }),
      size({
        padding: VIEWPORT_PADDING,
        apply({ rects, availableWidth, availableHeight, elements }) {
          const maxWidth = Math.max(120, availableWidth);
          const minWidth = Math.min(Math.max(rects.reference.width, 148), maxWidth);
          const maxHeight = Math.max(120, Math.min(PREFERRED_MAX_HEIGHT, availableHeight));
          Object.assign(elements.floating.style, {
            minWidth: `${minWidth}px`,
            maxWidth: `${maxWidth}px`,
            maxHeight: `${maxHeight}px`,
          });
        },
      }),
    ],
  });

  const setTriggerRef = useCallback(
    (node: HTMLButtonElement | null) => {
      triggerElRef.current = node;
      refs.setReference(node);
    },
    [refs]
  );

  const setMenuRef = useCallback(
    (node: HTMLDivElement | null) => {
      menuElRef.current = node;
      refs.setFloating(node);
    },
    [refs]
  );

  const openMenu = useCallback(
    (initialIndex?: number) => {
      const trigger = triggerElRef.current;
      if (trigger) {
        const host = trigger.closest('[data-shiur-theme]');
        setThemeAttr(host?.getAttribute('data-shiur-theme') ?? null);
        setDirAttr(getComputedStyle(trigger).direction === 'ltr' ? 'ltr' : 'rtl');
      }
      setActiveIndex(
        initialIndex !== undefined
          ? initialIndex
          : selectedIndex >= 0
            ? selectedIndex
            : 0
      );
      setOpen(true);
    },
    [selectedIndex]
  );

  const closeMenu = useCallback((restoreFocus = false) => {
    setOpen(false);
    setActiveIndex(-1);
    if (restoreFocus) {
      triggerElRef.current?.focus();
    }
  }, []);

  const selectIndex = useCallback(
    (index: number) => {
      const opt = options[index];
      if (!opt) return;
      onChange(opt.value);
      closeMenu(true);
    },
    [closeMenu, onChange, options]
  );

  // Dismiss on outside click or Escape key
  useEffect(() => {
    if (!open) return;
    const handlePointerDown = (e: MouseEvent | TouchEvent) => {
      const target = e.target as Node | null;
      if (
        target &&
        (triggerElRef.current?.contains(target) || menuElRef.current?.contains(target))
      ) {
        return;
      }
      closeMenu(false);
    };
    const handleKeyGlobal = (e: globalThis.KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        closeMenu(true);
      }
    };

    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('touchstart', handlePointerDown, { passive: true });
    document.addEventListener('keydown', handleKeyGlobal);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('touchstart', handlePointerDown);
      document.removeEventListener('keydown', handleKeyGlobal);
    };
  }, [closeMenu, open]);

  // Keep active option scrolled into view
  useEffect(() => {
    if (!open || activeIndex < 0) return;
    optionRefs.current[activeIndex]?.scrollIntoView({ block: 'nearest' });
  }, [activeIndex, open]);

  // Focus menu container when positioned so keyboard navigation works immediately
  useEffect(() => {
    if (!open || !isPositioned) return;
    menuElRef.current?.focus({ preventScroll: true });
  }, [isPositioned, open]);

  // Clean up typeahead timer
  useEffect(() => {
    return () => {
      if (typeTimerRef.current !== null) {
        window.clearTimeout(typeTimerRef.current);
      }
    };
  }, []);

  const handleTypeahead = (char: string) => {
    const next = (typeBufferRef.current + char).toLowerCase();
    typeBufferRef.current = next;
    if (typeTimerRef.current !== null) window.clearTimeout(typeTimerRef.current);
    typeTimerRef.current = window.setTimeout(() => {
      typeBufferRef.current = '';
    }, 500);

    const found = options.findIndex((opt) =>
      opt.label.toLowerCase().includes(next)
    );
    if (found >= 0) {
      setActiveIndex(found);
    }
  };

  const handleTriggerKeyDown = (e: KeyboardEvent<HTMLButtonElement>) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      openMenu(selectedIndex >= 0 ? selectedIndex : 0);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      openMenu(selectedIndex >= 0 ? selectedIndex : options.length - 1);
    } else if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      if (open) closeMenu(true);
      else openMenu();
    }
  };

  const handleMenuKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIndex((prev) => (prev + 1) % options.length);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIndex((prev) => (prev - 1 + options.length) % options.length);
    } else if (e.key === 'Home') {
      e.preventDefault();
      setActiveIndex(0);
    } else if (e.key === 'End') {
      e.preventDefault();
      setActiveIndex(options.length - 1);
    } else if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      if (activeIndex >= 0) selectIndex(activeIndex);
    } else if (e.key === 'Tab') {
      closeMenu(false);
    } else if (e.key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey) {
      handleTypeahead(e.key);
    }
  };

  return (
    <>
      <button
        ref={setTriggerRef}
        id={triggerId}
        type="button"
        role="combobox"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={open ? listboxId : undefined}
        aria-label={ariaLabel}
        onClick={() => (open ? closeMenu(false) : openMenu())}
        onKeyDown={handleTriggerKeyDown}
        className={`inline-flex ${heightClass} min-w-0 cursor-pointer items-center justify-between gap-2 whitespace-nowrap rounded-sm border bg-white px-3 text-xs font-medium text-[#1C1917] transition-colors focus-visible:border-[var(--accent-fill)] focus-visible:outline-none dark:bg-[#181C23] dark:text-[#F4F0E8] ${
          open
            ? 'border-[var(--accent-fill)] ring-1 ring-[var(--accent-fill)]/25'
            : 'border-[#D9D2C4] hover:border-[#A8A29E] dark:border-[#2A2E37] dark:hover:border-[#4A505E]'
        } ${className}`}
      >
        <span className="truncate">{selectedOption?.label ?? ''}</span>
        <ChevronDown
          aria-hidden="true"
          className={`h-3.5 w-3.5 shrink-0 text-[#78716C] transition-transform duration-150 dark:text-[#A8A29E] ${
            open ? 'rotate-180 text-[var(--accent-text)]' : ''
          }`}
        />
      </button>

      {open &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            ref={setMenuRef}
            id={listboxId}
            role="listbox"
            tabIndex={-1}
            aria-label={ariaLabel}
            aria-activedescendant={
              activeIndex >= 0 ? `${listboxId}-opt-${activeIndex}` : undefined
            }
            data-shiur-theme={themeAttr ?? undefined}
            dir={dirAttr}
            onKeyDown={handleMenuKeyDown}
            style={{
              ...floatingStyles,
              visibility: isPositioned ? 'visible' : 'hidden',
            }}
            className="z-[1100] overflow-y-auto overscroll-contain rounded-sm border border-[#D9D2C4] bg-[#FCFBF8] p-1 text-[#1C1917] shadow-[0_10px_30px_rgba(28,25,23,0.14)] outline-none dark:border-[#2E3442] dark:bg-[#181C23] dark:text-[#F4F0E8] dark:shadow-[0_12px_34px_rgba(0,0,0,0.55)]"
          >
            {(() => {
              const sections: Array<{ group?: string; items: Array<{ opt: CustomSelectOption; idx: number }> }> = [];
              options.forEach((opt, idx) => {
                const last = sections[sections.length - 1];
                if (last && last.group === opt.group) {
                  last.items.push({ opt, idx });
                } else {
                  sections.push({ group: opt.group, items: [{ opt, idx }] });
                }
              });

              return sections.map((section, sIdx) => {
                const headerId = section.group ? `${listboxId}-grp-${sIdx}` : undefined;
                const optionButtons = section.items.map(({ opt, idx }) => {
                  const isSelected = idx === selectedIndex;
                  const isActive = idx === activeIndex;
                  return (
                    <button
                      key={opt.value}
                      ref={(el) => {
                        optionRefs.current[idx] = el;
                      }}
                      id={`${listboxId}-opt-${idx}`}
                      type="button"
                      role="option"
                      aria-selected={isSelected}
                      onMouseEnter={() => setActiveIndex(idx)}
                      onClick={() => selectIndex(idx)}
                      className={`flex min-h-[36px] w-full cursor-pointer items-center justify-between gap-3 rounded-xs px-2.5 py-1.5 text-right text-xs transition-colors ${
                        isSelected
                          ? 'bg-[var(--accent-soft)] font-semibold text-[var(--accent-text)]'
                          : isActive
                            ? 'bg-[#EFECE4] text-[#1C1917] dark:bg-[#232833] dark:text-[#F4F0E8]'
                            : 'text-[#44403C] hover:bg-[#EFECE4] dark:text-[#CFCBC2] dark:hover:bg-[#232833]'
                      }`}
                    >
                      <span className="truncate">{opt.label}</span>
                      {isSelected && (
                        <Check
                          aria-hidden="true"
                          className="h-3.5 w-3.5 shrink-0 text-[var(--accent-text)]"
                        />
                      )}
                    </button>
                  );
                });

                if (!section.group) {
                  return <div key={`ungrouped-${sIdx}`}>{optionButtons}</div>;
                }

                return (
                  <div
                    key={`group-${section.group}-${sIdx}`}
                    role="group"
                    aria-labelledby={headerId}
                    className={
                      sIdx > 0
                        ? 'mt-1 border-t border-[#E5DFD3] pt-1 dark:border-[#262B35]'
                        : ''
                    }
                  >
                    <div
                      id={headerId}
                      role="presentation"
                      className="select-none px-2.5 pt-1.5 pb-1 text-right text-[11px] font-semibold tracking-wide text-[#78716C] dark:text-[#8E95A2]"
                    >
                      {section.group}
                    </div>
                    {optionButtons}
                  </div>
                );
              });
            })()}
          </div>,
          document.body
        )}
    </>
  );
}
