/**
 * Placed in streaming fallbacks. Request-time content streams in after the static
 * shell and needs JavaScript to be shown, so without it the fallback would wait forever.
 */
export function NoScriptNotice() {
  return (
    <noscript>
      <p>This page needs JavaScript to show its window. Please turn JavaScript on and reload.</p>
    </noscript>
  );
}
