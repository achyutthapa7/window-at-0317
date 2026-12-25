/**
 * The experience's pure state machine (CP14). The URL is the source of truth:
 * a route maps to a target view, and `transition` decides how the scene gets there.
 * Illegal transitions return the current state unchanged.
 */
export type View = "building" | "reading" | "archive" | "leave" | "about" | "room" | "other";
export type Event = { type: "route"; view: View } | { type: "sceneLost" };
export type State = { view: View; scene: boolean };

const ROUTES: ReadonlyArray<[RegExp, View]> = [
  [/^\/$/, "building"],
  [/^\/m\/\d{4}-\d{2}-\d{2}\/?$/, "reading"],
  // CP63 (D91): inside the room behind today's window.
  [/^\/m\/\d{4}-\d{2}-\d{2}\/inside\/?$/, "room"],
  [/^\/archive\/?$/, "archive"],
  [/^\/leave(\/.*)?$/, "leave"],
  [/^\/about\/?$/, "about"],
  [/^\/room\/[^/]+\/?$/, "room"],
];

/** CP39: the room slug in `/room/<slug>`, or null. */
export function roomSlug(pathname: string): string | null {
  return /^\/room\/([^/]+)\/?$/.exec(pathname)?.[1] ?? null;
}

export function viewFor(pathname: string): View {
  for (const [re, view] of ROUTES) if (re.test(pathname)) return view;
  return "other";
}

export const initial = (pathname: string): State => ({ view: viewFor(pathname), scene: true });

export function transition(state: State, event: Event): State {
  switch (event.type) {
    case "route":
      return event.view === state.view ? state : { ...state, view: event.view };
    case "sceneLost":
      return state.scene ? { ...state, scene: false } : state;
  }
}

/** CP63: whether the URL is inside the room behind the current moment's window. */
export function insideMoment(pathname: string, currentDate: string | null): boolean {
  return currentDate !== null && pathname.replace(/\/$/, "") === `/m/${currentDate}/inside`;
}

/** Whether the hero window should be open for this view and the current moment. */
export function wantsOpen(state: State, pathname: string, currentDate: string | null): boolean {
  return (
    state.view === "reading" &&
    currentDate !== null &&
    pathname.replace(/\/$/, "") === `/m/${currentDate}`
  );
}
