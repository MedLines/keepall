"use client";

import { ScrollArea } from "@/components/ui/scroll-area";
import { useTranslations } from "@/i18n/use-translations";

import {
  type CSSProperties,
  type FormEvent,
  type KeyboardEvent,
  useCallback,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { createPortal } from "react-dom";
import { Button } from "@/components/ui/button";
import { fieldClassName } from "@/components/ui/text-field";

export type OrgNameSuggestion = { id: string; name: string };

type SuggestionPosition = Pick<CSSProperties, "top" | "left" | "width" | "height">;

type Props = {
  inputId: string;
  label: string;
  hideLabel?: boolean;
  placeholder?: string;
  value: string;
  onChange: (value: string) => void;
  suggestions: OrgNameSuggestion[];
  disabled?: boolean;
  pending?: boolean;
  submitLabel?: string;
  error?: string | null;
  onSubmit: (name: string) => void;
  onCancel?: () => void;
  compact?: boolean;
  /** Use inside another form so Enter adds a name instead of submitting the parent. */
  embedded?: boolean;
  /** When false, the list appears only after the user types. Default true. */
  suggestWhenEmpty?: boolean;
};

/** Typeahead for tag or collection names — pick existing or submit a new name. */
export function OrgNameSuggest({
  inputId,
  label,
  hideLabel = false,
  placeholder,
  value,
  onChange,
  suggestions,
  disabled = false,
  pending = false,
  submitLabel,
  error = null,
  onSubmit,
  onCancel,
  compact = false,
  embedded = false,
  suggestWhenEmpty = true,
}: Props) {
  const listboxId = useId();
  const t = useTranslations("Organizer");
  const [listOpen, setListOpen] = useState(false);
  const [suggestionPosition, setSuggestionPosition] = useState<SuggestionPosition | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const filtered = useMemo(() => {
    const query = value.trim().toLowerCase();
    const matches = query
      ? suggestions.filter((entry) =>
          entry.name.toLowerCase().includes(query),
        )
      : suggestWhenEmpty
        ? suggestions
        : [];
    return matches.slice(0, 8);
  }, [value, suggestions, suggestWhenEmpty]);
  const suggestionsVisible = listOpen && filtered.length > 0;

  const positionSuggestions = useCallback(() => {
    const input = inputRef.current;
    if (!input) {
      return;
    }

    const rect = input.getBoundingClientRect();
    const viewportHeight = window.innerHeight;
    const margin = 8;
    const preferredHeight = 160;
    const spaceBelow = viewportHeight - rect.bottom - margin;
    const spaceAbove = rect.top - margin;
    const openBelow = spaceBelow >= preferredHeight || spaceBelow >= spaceAbove;
    const height = Math.max(0, Math.min(preferredHeight, openBelow ? spaceBelow : spaceAbove));

    setSuggestionPosition({
      // Physical: measured viewport geometry; the list spans the input's full width in either direction.
      left: rect.left,
      top: openBelow ? rect.bottom + margin : rect.top - margin - height,
      width: rect.width,
      height,
    });
  }, []);

  useLayoutEffect(() => {
    if (!suggestionsVisible) {
      return;
    }

    positionSuggestions();
    window.addEventListener("resize", positionSuggestions);
    window.addEventListener("scroll", positionSuggestions, true);
    return () => {
      window.removeEventListener("resize", positionSuggestions);
      window.removeEventListener("scroll", positionSuggestions, true);
    };
  }, [positionSuggestions, suggestionsVisible]);

  function submitName(name: string) {
    const trimmed = name.trim();
    if (!trimmed || disabled) {
      return;
    }
    setListOpen(false);
    onSubmit(trimmed);
  }

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    submitName(value);
  }

  function handleKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === "Escape") {
      if (listOpen) {
        event.preventDefault();
        event.stopPropagation();
        setListOpen(false);
      } else {
        onCancel?.();
      }
      return;
    }

    if (
      embedded &&
      event.key === "Enter" &&
      !event.metaKey &&
      !event.ctrlKey
    ) {
      event.preventDefault();
      submitName(value);
    }
  }

  // The field and its Add button share one height: md in a compact row, lg otherwise.
  const inputClass = fieldClassName({ size: compact ? "md" : "lg", className: compact ? "min-w-0 flex-1 disabled:opacity-60" : "disabled:opacity-60" });

  const fields = (
    <>
      <label className={hideLabel ? "sr-only" : "text-sm font-medium"} htmlFor={inputId}>
        {label}
      </label>
      <div
        className={
          compact
            ? "flex gap-1"
            : "mt-1 flex flex-wrap items-end gap-2"
        }
      >
        <div className={compact ? "relative min-w-0 flex-1" : "relative min-w-40 flex-1"}>
          <input
            ref={inputRef}
            autoComplete="off"
            className={`${inputClass} w-full`}
            disabled={disabled}
            id={inputId}
            list={undefined}
            placeholder={placeholder}
            role="combobox"
            aria-autocomplete="list"
            aria-expanded={suggestionsVisible}
            aria-controls={suggestionsVisible ? listboxId : undefined}
            value={value}
            onFocus={() => setListOpen(true)}
            onBlur={() => setListOpen(false)}
            onChange={(event) => {
              setListOpen(true);
              onChange(event.target.value);
            }}
            onKeyDown={handleKeyDown}
          />
          {suggestionsVisible && suggestionPosition
            ? createPortal(
            // eslint-disable-next-line shadcn/no-inline-styles -- Fixed position measured from the input.
            <ScrollArea className="ui-popover fixed z-[100] py-1" viewportClassName="scroll-fade" style={suggestionPosition}>
              <ul
                id={listboxId}
                role="listbox"
              >
                {filtered.map((entry) => (
                  <li key={entry.id} role="presentation">
                    {/* oxlint-disable-next-line design-system/no-rebuilt-primitives -- a listbox option on ui-menu-item, not a button control */}
                    <button
                      className="ui-menu-item block w-full text-start text-sm text-text-primary"
                      type="button"
                      role="option"
                      aria-selected={entry.name === value}
                      disabled={disabled}
                      onMouseDown={(event) => event.preventDefault()}
                      onClick={() => {
                        onChange(entry.name);
                        submitName(entry.name);
                      }}
                    >
                      {entry.name}
                    </button>
                  </li>
                ))}
              </ul>
            </ScrollArea>,
            document.body,
          )
            : null}
        </div>
        <Button
          size={compact ? "md" : "lg"}
          className="shrink-0"
          disabled={disabled}
          type={embedded ? "button" : "submit"}
          onClick={
            embedded
              ? () => {
                  submitName(value);
                }
              : undefined
          }
        >
          {pending ? "…" : submitLabel ?? t("add")}
        </Button>
      </div>
      {error ? (
        <p
          className={`${compact ? "mt-1 text-xs" : "mt-2 text-sm"} text-text-danger`}
          role="alert"
        >
          {error}
        </p>
      ) : null}
    </>
  );

  if (embedded) {
    return <div className={compact ? "w-full" : undefined}>{fields}</div>;
  }

  return (
    <form className={compact ? "w-full" : undefined} onSubmit={handleSubmit}>
      {fields}
    </form>
  );
}
