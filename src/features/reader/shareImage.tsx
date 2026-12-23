import { ImageResponse } from "next/og";
import { site } from "@/shared/site";

export const shareImageSize = { width: 1200, height: 630 };

/**
 * Share preview (Q21 default): title and date only, never the moment's body, so a
 * later takedown cannot live on in cached previews. Unknown and unreleased dates get
 * the generic image (no existence leak).
 */
export function shareImage(moment: { heading: string; date: string } | null) {
  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        padding: "72px",
        background: "linear-gradient(180deg, #121a27 0%, #06080d 75%)",
        color: "#ece6da",
        fontFamily: "Georgia, serif",
      }}
    >
      <div style={{ display: "flex", fontSize: 28, color: "#8794a6", letterSpacing: 2 }}>
        {site.name.toUpperCase()}
      </div>
      <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>
        {/* A single lit window: the product's one image. */}
        <div
          style={{
            width: 72,
            height: 96,
            background: "#e9b872",
            boxShadow: "0 0 80px 10px rgba(233,184,114,0.35)",
            borderRadius: 2,
          }}
        />
        <div
          style={{ display: "flex", fontSize: moment ? 64 : 72, lineHeight: 1.1, maxWidth: 1000 }}
        >
          {moment ? moment.heading : site.promise}
        </div>
        <div style={{ display: "flex", fontSize: 30, color: "#cfc8bb" }}>
          {moment
            ? `The window that opened on ${moment.date}, 03:17 UTC`
            : "Every day at 03:17 UTC"}
        </div>
      </div>
    </div>,
    shareImageSize,
  );
}
