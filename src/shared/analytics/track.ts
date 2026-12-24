import { analyticsEvent, type AnalyticsEvent } from "./events";

export type Transport = (event: AnalyticsEvent) => void;

/** No provider until Q11 is decided: events are validated and dropped. */
const defaultTransport: Transport = (event) => {
  if (process.env.NODE_ENV === "development") console.debug("[analytics]", event);
};

let current: Transport = defaultTransport;

/**
 * Installs the provider's transport once Q11 is decided (and lets tests listen).
 * `null` restores the default, which drops events.
 */
export function setAnalyticsTransport(transport: Transport | null): void {
  current = transport ?? defaultTransport;
}

/** Validate against the closed vocabulary, then hand to the transport. Never throws. */
export function track(event: AnalyticsEvent, transport: Transport = current): void {
  const parsed = analyticsEvent.safeParse(event);
  if (parsed.success) transport(parsed.data);
}
