// The pending "Choose a section" slot at the end of Review's body.
//
// One component at every size. It is a CSS size container (`.review-picker`
// in styles.css) and the container queries there pick the arrangement from
// the slot's OWN allocated box, not the window:
//   - tall enough  → three labeled tiles over two
//   - short        → one row of five icon buttons, the hovered / focused
//                    name as a caption underneath
//   - narrow       → a labeled list that scrolls inside the slot
// The same five native <button>s stay mounted through all three, so a resize
// never drops keyboard focus. Each carries its name as `aria-label`, so the
// compact row (visible label hidden) loses nothing for a screen reader.
import { useState, type KeyboardEvent } from "react";
import { motion } from "framer-motion";
import { Check, LayoutGrid, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { hoverPop } from "@/lib/animations";
import { HOVER_RING, TILE_IDLE, TILE_SELECTED } from "@/lib/styles";
import { cn } from "@/lib/utils";
import { LAYOUT_ONLY_ATTR, OWNS_ESCAPE_ATTR } from "@/lib/ownsKeys";
import {
  REVIEW_COPY,
  SECTION_NAMES,
  SECTION_ORDER,
  type SectionKey,
} from "./reviewLayout";
import { PICKER_TITLE_ID, SECTION_ICONS } from "./reviewSectionIcons";
import { useT } from "@/lib/i18n";

/** A choice is a Tools tile: the rail's own surfaces, border, halo, press and
 *  icon pop (lib/styles.ts, lib/animations.ts). Its size and arrangement are
 *  Review's, in styles.css. An open section wears the SELECTED tile, whole
 *  border and raised surface, with its check; its quieter ink, the
 *  not-allowed cursor and the missing hover say it cannot be added again. */
const CHOICE = "review-choice group transition-all duration-200 ease-out";
const CHOICE_IDLE = cn(TILE_IDLE, HOVER_RING);
const CHOICE_OPEN = cn(TILE_SELECTED, "cursor-not-allowed text-text-muted");

interface Props {
  /** Sections already open: shown checked and disabled, in place. */
  open: readonly SectionKey[];
  onChoose: (key: SectionKey) => void;
  onCancel: () => void;
}

export function ReviewPicker({ open, onChoose, onCancel }: Props) {
  useT(); // SECTION_NAMES and REVIEW_COPY follow the language
  // The compact row's caption: whichever choice the pointer or focus is on.
  const [caption, setCaption] = useState<SectionKey | null>(null);

  const onKeyDown = (e: KeyboardEvent<HTMLElement>) => {
    if (e.key !== "Escape") return;
    // Cancels THIS picker only. Stopped here so the same key does not also
    // reach the window-level shortcuts (which would, say, drop a selection)
    // — focus being inside the picker is the user saying which thing they
    // meant. The canvas's capture-phase listeners run before this one, so
    // they skip it by OWNS_ESCAPE_ATTR (lib/ownsKeys.ts).
    e.preventDefault();
    e.stopPropagation();
    onCancel();
  };

  return (
    <div className="review-picker" onKeyDown={onKeyDown} {...{ [OWNS_ESCAPE_ATTR]: "", [LAYOUT_ONLY_ATTR]: "" }}>
      <div className="review-section-head">
        <LayoutGrid className="h-3.5 w-3.5 shrink-0" aria-hidden />
        <h3 id={PICKER_TITLE_ID} className="review-section-name" tabIndex={-1}>
          {REVIEW_COPY.pickerTitle}
        </h3>
        <div className="review-section-actions">
          <Button
            size="tiny"
            className="review-close"
            onClick={onCancel}
            aria-label={REVIEW_COPY.pickerCancel}
            title={REVIEW_COPY.pickerCancel}
          >
            <X className="h-4 w-4" />
          </Button>
        </div>
      </div>
      <div className="review-picker-body">
        <div className="review-choices" role="group" aria-labelledby={PICKER_TITLE_ID}>
          {SECTION_ORDER.map((key) => {
            const name = SECTION_NAMES[key];
            const isOpen = open.includes(key);
            const Icon = SECTION_ICONS[key];
            return (
              <motion.button
                key={key}
                type="button"
                whileHover={isOpen ? undefined : "hover"}
                className={cn(CHOICE, isOpen ? CHOICE_OPEN : CHOICE_IDLE)}
                data-choice={key}
                disabled={isOpen}
                aria-label={isOpen ? REVIEW_COPY.alreadyOpen(name) : name}
                title={isOpen ? REVIEW_COPY.alreadyOpen(name) : name}
                onClick={() => onChoose(key)}
                onFocus={() => setCaption(key)}
                onBlur={() => setCaption((c) => (c === key ? null : c))}
                onPointerEnter={() => setCaption(key)}
                onPointerLeave={() => setCaption((c) => (c === key ? null : c))}
              >
                {isOpen && <Check className="review-choice-check" aria-hidden />}
                <motion.span variants={hoverPop} className="flex shrink-0">
                  <Icon className="review-choice-icon" aria-hidden />
                </motion.span>
                {/* Hidden from AT: the button's aria-label is its name. */}
                <span
                  className={cn(
                    "review-choice-label text-text-secondary",
                    !isOpen && "group-hover:text-text-primary",
                  )}
                  aria-hidden
                >
                  {name}
                </span>
              </motion.button>
            );
          })}
        </div>
        {/* Compact row only (CSS). Decorative: every button already says its
            own name, so this must not announce it a second time. */}
        <p className="review-choice-caption" aria-hidden>
          {caption ? SECTION_NAMES[caption] : "\u00a0"}
        </p>
        {open.length > 0 && <p className="review-picker-hint">{REVIEW_COPY.pickerHint}</p>}
      </div>
    </div>
  );
}
