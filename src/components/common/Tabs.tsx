import type { KeyboardEvent, ReactNode } from "react";
import { useI18n } from "../../hooks/useI18n";
import { Icon, type IconName } from "./Icon";

/** One tab: a stable id, its label, and an optional pictogram. */
export interface TabItem {
  id: string;
  label: string;
  icon?: IconName;
}

/**
 * DOM id of a tab button, used to link tabs and panels for assistive tech.
 *
 * @param id - Tab id.
 * @returns The element id.
 */
const tabButtonId = (id: string): string => `tab-${id}`;

/**
 * DOM id of a tab panel.
 *
 * @param id - Tab id.
 * @returns The element id.
 */
const tabPanelId = (id: string): string => `tabpanel-${id}`;

/** Props of {@link TabList}. */
export interface TabListProps {
  tabs: readonly TabItem[];
  /** Id of the selected tab. */
  active: string;
  onChange(id: string): void;
  /** Accessible name of the whole tab group. */
  label: string;
}

/**
 * Flat tab strip: plain labels over a baseline, with the selected tab marked
 * by a thick underline and brighter text. It deliberately does not use the
 * raised push-keys, which read as action buttons. It scrolls sideways on narrow
 * screens instead of wrapping. It follows the ARIA tabs pattern: only the
 * selected tab is in the tab order, the arrow keys move between tabs (flipped
 * in right-to-left layouts so they match what is on screen), and Home/End jump
 * to the ends.
 *
 * @param props - See {@link TabListProps}.
 * @returns The tab list.
 */
export function TabList({ tabs, active, onChange, label }: TabListProps) {
  const { dir } = useI18n();

  /**
   * Moves the selection with the keyboard and keeps focus on the new tab.
   *
   * @param event - Key event bubbling from a tab key.
   */
  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const index = tabs.findIndex((tab) => tab.id === active);
    // The "next" tab is on the right in left-to-right layouts and on the left in right-to-left ones.
    const forward = dir === "rtl" ? "ArrowLeft" : "ArrowRight";
    const backward = dir === "rtl" ? "ArrowRight" : "ArrowLeft";
    let next: number;
    if (event.key === forward) next = (index + 1) % tabs.length;
    else if (event.key === backward) next = (index - 1 + tabs.length) % tabs.length;
    else if (event.key === "Home") next = 0;
    else if (event.key === "End") next = tabs.length - 1;
    else return;
    event.preventDefault();
    const target = tabs[next];
    if (!target) return;
    onChange(target.id);
    document.getElementById(tabButtonId(target.id))?.focus();
  };

  return (
    <div
      role="tablist"
      aria-label={label}
      onKeyDown={onKeyDown}
      // The baseline runs under every tab; the selected tab's underline sits on top of it.
      className="flex overflow-x-auto border-b-2 border-paper/20 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
    >
      {tabs.map((tab) => {
        const selected = tab.id === active;
        return (
          <button
            key={tab.id}
            type="button"
            id={tabButtonId(tab.id)}
            role="tab"
            aria-selected={selected}
            aria-controls={tabPanelId(tab.id)}
            // Roving tabindex: Tab enters the group once, arrows move within it.
            tabIndex={selected ? 0 : -1}
            onClick={() => onChange(tab.id)}
            // -mb-0.5 lets the underline cover the baseline. The focus ring is drawn inside
            // because the strip clips overflow, which would hide an outside ring.
            className={`-mb-0.5 flex min-h-12 shrink-0 items-center gap-1.5 whitespace-nowrap border-b-4 px-4 font-display text-sm font-black uppercase tracking-wide transition-colors focus-visible:outline-offset-[-3px] ${
              selected ? "border-sun text-paper" : "border-transparent text-muted hover:text-paper"
            }`}
          >
            {tab.icon ? <Icon name={tab.icon} size={16} /> : null}
            {tab.label}
          </button>
        );
      })}
    </div>
  );
}

/** Props of {@link TabPanel}. */
export interface TabPanelProps {
  id: string;
  /** Whether this panel's tab is selected. */
  active: boolean;
  children: ReactNode;
}

/**
 * Content of one tab. Hidden panels stay mounted, so anything typed into them
 * (and any running work) survives switching tabs. Give it a single child: the
 * panel itself carries no layout classes, because a `display` utility would
 * override the `hidden` attribute.
 *
 * @param props - See {@link TabPanelProps}.
 * @returns The tab panel.
 */
export function TabPanel({ id, active, children }: TabPanelProps) {
  return (
    <div role="tabpanel" id={tabPanelId(id)} aria-labelledby={tabButtonId(id)} hidden={!active}>
      {children}
    </div>
  );
}
