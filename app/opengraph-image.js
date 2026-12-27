import { ImageResponse } from "next/og";

export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export const alt = "iiaaya Chess: play online free";

export default function Image() {
  return new ImageResponse(
    <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "center", padding: 90, background: "#101827", color: "#edf2f7" }}>
      <div style={{ fontSize: 96 }}>iiaaya Chess</div>
      <div style={{ fontSize: 40, color: "#d8aa66" }}>Play free with friends or the computer</div>
    </div>,
    size
  );
}
