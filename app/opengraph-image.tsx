import { ImageResponse } from "next/og";
import { SITE_NAME } from "@/lib/site";

export const alt = "WesternScope - Course reviews for Western University";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

// Default Open Graph image used for every route without a more specific one
// (home, /courses, /about). Western purple (#4F2683) branding.
export default function Image() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          padding: "80px",
          backgroundColor: "#4F2683",
          backgroundImage: "linear-gradient(135deg, #4F2683 0%, #2E1650 100%)",
          color: "white",
          fontFamily: "sans-serif",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 32 }}>
          {/* The logo mark, inverted (purple on white) to stand out here. */}
          <svg width="112" height="112" viewBox="0 0 64 64">
            <rect width="64" height="64" rx="14" fill="#ffffff" />
            <circle cx="32" cy="32" r="17" fill="none" stroke="#4f2683" strokeWidth="5" />
            <line x1="32" y1="8" x2="32" y2="19" stroke="#4f2683" strokeWidth="5" strokeLinecap="round" />
            <line x1="32" y1="45" x2="32" y2="56" stroke="#4f2683" strokeWidth="5" strokeLinecap="round" />
            <line x1="8" y1="32" x2="19" y2="32" stroke="#4f2683" strokeWidth="5" strokeLinecap="round" />
            <line x1="45" y1="32" x2="56" y2="32" stroke="#4f2683" strokeWidth="5" strokeLinecap="round" />
            <circle cx="32" cy="32" r="4.5" fill="#4f2683" />
          </svg>
          <div style={{ fontSize: 96, fontWeight: 700, letterSpacing: "-0.03em" }}>
            {SITE_NAME}
          </div>
        </div>
        <div style={{ marginTop: 24, fontSize: 44, color: "#E5D9F2" }}>
          Course reviews for Western University
        </div>
      </div>
    ),
    { ...size },
  );
}
