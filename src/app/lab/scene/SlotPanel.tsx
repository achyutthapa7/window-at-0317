"use client";

import type { SlotState } from "@/scene/building/slotStates";
import { BUILDING_SLOTS } from "@/shared/slots/building.generated";
import styles from "./lab-scene.module.css";

const STATES: SlotState[] = ["dark", "inhabited", "archived", "current", "expectant", "removed"];
const ELIGIBLE = BUILDING_SLOTS.filter((s) => s.storyEligible);

/** Mock data (lab only): one current slot and a scatter of archived ones. */
export function mockStates(): Record<string, SlotState> {
  const states: Record<string, SlotState> = { WIN_F06_B04_A: "current" };
  ELIGIBLE.filter((_, i) => i % 11 === 3).forEach((s) => (states[s.id] = "archived"));
  return states;
}

type Props = {
  states: Record<string, SlotState>;
  onChange: (states: Record<string, SlotState>) => void;
  selected: string;
  onSelect: (id: string) => void;
};

/** Dev-only slot-state toggles (CP06 verify step). */
export function SlotPanel({ states, onChange, selected, onSelect }: Props) {
  return (
    <fieldset className={styles.row}>
      <legend>Slot state</legend>
      <label className={styles.row}>
        <span>Slot</span>
        <select value={selected} onChange={(e) => onSelect(e.target.value)}>
          {BUILDING_SLOTS.map((s) => (
            <option key={s.id}>{s.id}</option>
          ))}
        </select>
      </label>
      <label className={styles.row}>
        <span>State</span>
        <select
          value={states[selected] ?? "(base)"}
          onChange={(e) => onChange({ ...states, [selected]: e.target.value as SlotState })}
        >
          <option disabled>(base)</option>
          {STATES.map((s) => (
            <option key={s}>{s}</option>
          ))}
        </select>
      </label>
      <button type="button" onClick={() => onChange(mockStates())}>
        Mock: 1 current + archived
      </button>
      <button type="button" onClick={() => onChange({})}>
        Reset to ambient
      </button>
    </fieldset>
  );
}
