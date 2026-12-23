import type { Instrumentation } from "next";
import { toErrorReport } from "@/shared/observability/scrub";

/**
 * Server error capture without a vendor (D51): every error Next.js catches is
 * logged as one scrubbed JSON line (no story text, no query strings), which the
 * host's log drain collects. Sentry plugs in here once a DSN exists (CP33 open).
 */
export const onRequestError: Instrumentation.onRequestError = async (error, request, context) => {
  const report = toErrorReport(error, {
    path: request.path,
    method: request.method,
    routeType: context.routeType,
  });
  console.error(JSON.stringify({ level: "error", event: "request_error", ...report }));
};
