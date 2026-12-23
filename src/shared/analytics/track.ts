import { analyticsEvent, type AnalyticsEvent } from "./events";

type Transport = (event: AnalyticsEvent) => void;

/** No provider until Q11 is decided: events are validated and dropped. */
const defaultTransport: Transport = (event) => {
  if (process.env.NODE_ENV === "development") console.debug("[analytics]", event);
};

/** Validate against the closed vocabulary, then hand to the transport. Never throws. */
export function track(event: AnalyticsEvent, transport: Transport = defaultTransport): void {
  const parsed = analyticsEvent.safeParse(event);
  if (parsed.success) transport(parsed.data);
}
