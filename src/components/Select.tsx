"use client";

import {
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent as ReactKeyboardEvent,
  type ReactNode,
} from "react";
import { createPortal } from "react-dom";
import { Check, ChevronDown, Search } from "lucide-react";

export interface SelectOption {
  value: string;
  label: string;
  description?: string;
  icon?: ReactNode;
  disabled?: boolean;
}

interface SelectProps {
  value: string;
  onChange: (value: string) => void;
  options: SelectOption[];
  ariaLabel?: string;
  placeholder?: string;
  disabled?: boolean;
  size?: "sm" | "md";
  className?: string;
  /** `true` always shows a filter box, `"auto"` shows it for long lists. */
  searchable?: boolean | "auto";
  id?: string;
}

interface MenuPosition {
  left: number;
  width: number;
  top?: number;
  bottom?: number;
  maxHeight: number;
  openUp: boolean;
}

const GAP = 6;
const MARGIN = 8;
const MAX_MENU_HEIGHT = 320;
const ROW_HEIGHT = 40;
const SEARCH_THRESHOLD = 8;

/**
 * Menus are rendered in a portal with `position: fixed`. Rendering them inside
 * the page tree is unreliable here: `.sp-card` uses backdrop-filter, which
 * creates a stacking context and a containing block, so an absolutely
 * positioned menu gets clipped by / hidden behind the next card.
 */
function computePosition(
  trigger: HTMLElement,
  rowCount: number,
  withSearch: boolean
): MenuPosition {
  const rect = trigger.getBoundingClientRect();
  const vw = window.innerWidth;
  const vh = window.innerHeight;

  const width = Math.min(Math.max(rect.width, 200), vw - MARGIN * 2);
  const left = Math.min(Math.max(rect.left, MARGIN), vw - width - MARGIN);

  const spaceBelow = vh - rect.bottom - GAP - MARGIN;
  const spaceAbove = rect.top - GAP - MARGIN;
  const desired = Math.min(
    MAX_MENU_HEIGHT,
    rowCount * ROW_HEIGHT + 12 + (withSearch ? 52 : 0)
  );
  const openUp = spaceBelow < desired && spaceAbove > spaceBelow;
  const available = openUp ? spaceAbove : spaceBelow;
  const maxHeight = Math.max(140, Math.min(MAX_MENU_HEIGHT, available));

  return openUp
    ? { left, width, bottom: vh - rect.top + GAP, maxHeight, openUp }
    : { left, width, top: rect.bottom + GAP, maxHeight, openUp };
}

function firstEnabled(options: SelectOption[]): number {
  return options.findIndex((o) => !o.disabled);
}

export function Select({
  value,
  onChange,
  options,
  ariaLabel,
  placeholder = "Select…",
  disabled = false,
  size = "md",
  className = "",
  searchable = "auto",
  id,
}: SelectProps) {
  const reactId = useId();
  const listId = `${reactId}-list`;
  const optionId = (i: number) => `${reactId}-opt-${i}`;

  const triggerRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);
  const typeahead = useRef<{ buffer: string; timer: number | null }>({
    buffer: "",
    timer: null,
  });

  const [open, setOpen] = useState(false);
  const [pos, setPos] = useState<MenuPosition | null>(null);
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(-1);

  const hasSearch =
    searchable === true ||
    (searchable === "auto" && options.length > SEARCH_THRESHOLD);

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return options;
    return options.filter(
      (o) =>
        o.label.toLowerCase().includes(q) ||
        o.value.toLowerCase().includes(q) ||
        (o.description || "").toLowerCase().includes(q)
    );
  }, [options, query]);

  const selected = options.find((o) => o.value === value) || null;

  const close = useCallback((returnFocus: boolean) => {
    setOpen(false);
    setQuery("");
    if (returnFocus) triggerRef.current?.focus();
  }, []);

  const openMenu = useCallback(() => {
    if (disabled || !triggerRef.current) return;
    setPos(computePosition(triggerRef.current, options.length, hasSearch));
    setQuery("");
    const idx = options.findIndex((o) => o.value === value && !o.disabled);
    setActive(idx >= 0 ? idx : firstEnabled(options));
    setOpen(true);
  }, [disabled, options, hasSearch, value]);

  const choose = useCallback(
    (opt: SelectOption | undefined) => {
      if (!opt || opt.disabled) return;
      if (opt.value !== value) onChange(opt.value);
      close(true);
    },
    [onChange, close, value]
  );

  // Close when the control becomes disabled while open.
  useEffect(() => {
    if (disabled && open) close(false);
  }, [disabled, open, close]);

  // Outside click / tap closes the menu.
  useEffect(() => {
    if (!open) return;
    function onPointerDown(e: PointerEvent) {
      const t = e.target as Node;
      if (triggerRef.current?.contains(t) || menuRef.current?.contains(t)) return;
      close(false);
    }
    document.addEventListener("pointerdown", onPointerDown);
    return () => document.removeEventListener("pointerdown", onPointerDown);
  }, [open, close]);

  // Keep the menu glued to the trigger on scroll / resize.
  useEffect(() => {
    if (!open) return;
    let frame = 0;
    function update(e?: Event) {
      if (e && e.target instanceof Node && menuRef.current?.contains(e.target)) {
        return; // scrolling the list itself
      }
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        if (!triggerRef.current) return;
        const r = triggerRef.current.getBoundingClientRect();
        // Trigger scrolled completely out of view: dismiss instead of floating.
        if (r.bottom < 0 || r.top > window.innerHeight) {
          close(false);
          return;
        }
        setPos(computePosition(triggerRef.current, options.length, hasSearch));
      });
    }
    window.addEventListener("scroll", update, true);
    window.addEventListener("resize", update);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", update, true);
      window.removeEventListener("resize", update);
    };
  }, [open, options.length, hasSearch, close]);

  // Focus the filter box when opening a searchable menu.
  useEffect(() => {
    if (open && hasSearch) searchRef.current?.focus();
  }, [open, hasSearch]);

  // Keep the active option visible while navigating with the keyboard.
  useEffect(() => {
    if (!open || active < 0) return;
    const opt = visible[active];
    if (!opt) return;
    const idx = options.indexOf(opt);
    document.getElementById(optionId(idx))?.scrollIntoView({ block: "nearest" });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, active, visible, options]);

  // Cleanup typeahead timer.
  useEffect(() => {
    const ta = typeahead.current;
    return () => {
      if (ta.timer) window.clearTimeout(ta.timer);
    };
  }, []);

  function onQueryChange(next: string) {
    setQuery(next);
    const q = next.trim().toLowerCase();
    const list = q
      ? options.filter(
          (o) =>
            o.label.toLowerCase().includes(q) ||
            o.value.toLowerCase().includes(q) ||
            (o.description || "").toLowerCase().includes(q)
        )
      : options;
    setActive(firstEnabled(list));
  }

  function move(delta: number) {
    if (visible.length === 0) return;
    const dir = delta > 0 ? 1 : -1;
    let i = active;
    let remaining = Math.abs(delta);
    while (remaining > 0) {
      let n = i + dir;
      while (n >= 0 && n < visible.length && visible[n]?.disabled) n += dir;
      if (n < 0 || n >= visible.length) break;
      i = n;
      remaining--;
    }
    if (i !== active) setActive(i);
  }

  function jumpTo(index: number, dir: 1 | -1) {
    let i = index;
    while (i >= 0 && i < visible.length && visible[i]?.disabled) i += dir;
    if (i >= 0 && i < visible.length) setActive(i);
  }

  function runTypeahead(key: string) {
    const ta = typeahead.current;
    if (ta.timer) window.clearTimeout(ta.timer);
    ta.buffer += key.toLowerCase();
    ta.timer = window.setTimeout(() => {
      ta.buffer = "";
    }, 600);

    const list = open ? visible : options;
    const startAt = open ? active : options.findIndex((o) => o.value === value);
    const offset = ta.buffer.length === 1 ? 1 : 0;
    for (let n = 0; n < list.length; n++) {
      const i = (startAt + offset + n + list.length) % list.length;
      const opt = list[i];
      if (!opt.disabled && opt.label.toLowerCase().startsWith(ta.buffer)) {
        if (open) setActive(i);
        else if (opt.value !== value) onChange(opt.value);
        return;
      }
    }
  }

  function onKeyDown(e: ReactKeyboardEvent) {
    if (disabled) return;

    if (!open) {
      if (["ArrowDown", "ArrowUp", "Enter", " "].includes(e.key)) {
        e.preventDefault();
        openMenu();
      } else if (e.key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey) {
        runTypeahead(e.key);
      }
      return;
    }

    switch (e.key) {
      case "ArrowDown":
        e.preventDefault();
        move(1);
        break;
      case "ArrowUp":
        e.preventDefault();
        move(-1);
        break;
      case "Home":
        if (hasSearch) return; // let the filter box handle caret movement
        e.preventDefault();
        jumpTo(0, 1);
        break;
      case "End":
        if (hasSearch) return;
        e.preventDefault();
        jumpTo(visible.length - 1, -1);
        break;
      case "PageDown":
        e.preventDefault();
        move(8);
        break;
      case "PageUp":
        e.preventDefault();
        move(-8);
        break;
      case "Enter":
        e.preventDefault(); // never submit the surrounding form
        choose(visible[active]);
        break;
      case " ":
        if (hasSearch) return; // space is a valid filter character
        e.preventDefault();
        choose(visible[active]);
        break;
      case "Escape":
        e.preventDefault();
        e.stopPropagation();
        close(true);
        break;
      case "Tab":
        close(false);
        break;
      default:
        if (!hasSearch && e.key.length === 1 && !e.ctrlKey && !e.metaKey) {
          runTypeahead(e.key);
        }
    }
  }

  const sizing =
    size === "sm" ? "px-3 py-2 text-xs" : "px-3.5 py-2.5 text-xs";
  const activeOption = visible[active];
  const activeDomId =
    open && activeOption ? optionId(options.indexOf(activeOption)) : undefined;

  return (
    <>
      <button
        ref={triggerRef}
        id={id}
        type="button"
        role="combobox"
        aria-label={ariaLabel}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={open ? listId : undefined}
        aria-activedescendant={!hasSearch ? activeDomId : undefined}
        disabled={disabled}
        onClick={() => (open ? close(false) : openMenu())}
        onKeyDown={onKeyDown}
        className={`sp-input flex w-full items-center justify-between gap-2 rounded-xl text-left font-semibold ${sizing} ${className}`}
      >
        <span className="flex min-w-0 items-center gap-2">
          {selected?.icon}
          <span
            className={`truncate ${selected ? "" : "sp-text-muted font-medium"}`}
          >
            {selected ? selected.label : placeholder}
          </span>
        </span>
        <ChevronDown
          className={`sp-text-muted h-3.5 w-3.5 shrink-0 transition-transform duration-150 ${
            open ? "rotate-180" : ""
          }`}
          aria-hidden="true"
        />
      </button>

      {open &&
        pos &&
        createPortal(
          <div
            ref={menuRef}
            data-open-up={pos.openUp}
            className="sp-menu flex flex-col overflow-hidden rounded-2xl p-1.5"
            style={{
              position: "fixed",
              left: pos.left,
              width: pos.width,
              top: pos.top,
              bottom: pos.bottom,
              maxHeight: pos.maxHeight,
              zIndex: 100,
            }}
          >
            {hasSearch && (
              <div className="relative shrink-0 px-0.5 pb-1.5">
                <Search
                  className="sp-text-muted pointer-events-none absolute left-3 top-2.5 h-3.5 w-3.5"
                  aria-hidden="true"
                />
                <input
                  ref={searchRef}
                  type="text"
                  role="searchbox"
                  value={query}
                  onChange={(e) => onQueryChange(e.target.value)}
                  onKeyDown={onKeyDown}
                  placeholder="Search…"
                  aria-label="Filter options"
                  aria-controls={listId}
                  aria-activedescendant={activeDomId}
                  autoComplete="off"
                  spellCheck={false}
                  className="sp-input w-full rounded-lg py-2 pl-8 pr-3 text-xs"
                />
              </div>
            )}

            <ul
              id={listId}
              role="listbox"
              aria-label={ariaLabel}
              className="sp-scroll min-h-0 flex-1 overflow-y-auto overscroll-contain"
              // Keep focus on the trigger / filter box when clicking an option.
              onMouseDown={(e) => e.preventDefault()}
            >
              {visible.length === 0 ? (
                <li className="sp-text-muted px-3 py-4 text-center text-xs">
                  No matches found
                </li>
              ) : (
                visible.map((opt, i) => {
                  const isSelected = opt.value === value;
                  return (
                    <li
                      key={opt.value}
                      id={optionId(options.indexOf(opt))}
                      role="option"
                      aria-selected={isSelected}
                      aria-disabled={opt.disabled || undefined}
                      data-active={i === active}
                      data-selected={isSelected}
                      onMouseMove={() => {
                        if (!opt.disabled && i !== active) setActive(i);
                      }}
                      onClick={() => choose(opt)}
                      className="sp-option flex items-center justify-between gap-3 rounded-lg px-3 py-2 text-xs"
                    >
                      <span className="flex min-w-0 items-center gap-2">
                        {opt.icon}
                        <span className="min-w-0">
                          <span className="block truncate font-semibold">
                            {opt.label}
                          </span>
                          {opt.description && (
                            <span className="sp-text-muted block truncate text-[11px] font-normal">
                              {opt.description}
                            </span>
                          )}
                        </span>
                      </span>
                      {isSelected && (
                        <Check
                          className="h-3.5 w-3.5 shrink-0"
                          aria-hidden="true"
                        />
                      )}
                    </li>
                  );
                })
              )}
            </ul>
          </div>,
          document.body
        )}
    </>
  );
}
