import { ImageResponse } from "next/og";

export const runtime = "edge";
export const alt = "ForecastMe — Demand Forecasting for Ecommerce";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OGImage() {
  // Simple chart path representing a forecast line
  const chartPoints = "M 120,380 L 200,350 L 280,360 L 360,330 L 440,310 L 520,320 L 600,280 L 680,260 L 760,240 L 840,220 L 920,190 L 1000,170 L 1080,150";

  return new ImageResponse(
    (
      <div
        style={{
          background: "linear-gradient(145deg, #04060c 0%, #0b1120 50%, #0a0f1e 100%)",
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          padding: "80px",
          position: "relative",
        }}
      >
        {/* Accent glow */}
        <div
          style={{
            position: "absolute",
            top: "100px",
            right: "150px",
            width: "400px",
            height: "400px",
            borderRadius: "50%",
            background: "radial-gradient(circle, rgba(0,229,160,0.12) 0%, transparent 70%)",
          }}
        />

        {/* Chart SVG */}
        <svg
          width="1200"
          height="630"
          viewBox="0 0 1200 630"
          style={{ position: "absolute", top: 0, left: 0, opacity: 0.3 }}
        >
          <path
            d={chartPoints}
            fill="none"
            stroke="#00e5a0"
            strokeWidth="3"
            strokeDasharray="8 4"
          />
          <path
            d={`${chartPoints} L 1080,400 L 120,400 Z`}
            fill="url(#ogGrad)"
            opacity="0.15"
          />
          <defs>
            <linearGradient id="ogGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#00e5a0" />
              <stop offset="100%" stopColor="#00e5a0" stopOpacity="0" />
            </linearGradient>
          </defs>
        </svg>

        {/* Logo mark */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: "14px",
            marginBottom: "32px",
          }}
        >
          <div
            style={{
              width: "40px",
              height: "40px",
              borderRadius: "10px",
              background: "rgba(0,229,160,0.1)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <div
              style={{
                width: "14px",
                height: "14px",
                borderRadius: "4px",
                background: "#00e5a0",
              }}
            />
          </div>
          <span
            style={{
              fontSize: "18px",
              fontWeight: 500,
              letterSpacing: "0.22em",
              textTransform: "uppercase" as const,
              color: "rgba(232,236,244,0.5)",
              fontFamily: "monospace",
            }}
          >
            ForecastMe
          </span>
        </div>

        {/* Heading */}
        <div
          style={{
            fontSize: "64px",
            fontWeight: 400,
            lineHeight: 1.1,
            color: "#e8ecf4",
            fontStyle: "italic",
            fontFamily: "serif",
            display: "flex",
            flexDirection: "column",
          }}
        >
          <span>Predict Demand.</span>
          <span style={{ color: "#00e5a0" }}>Act First.</span>
        </div>

        {/* Subtitle */}
        <p
          style={{
            fontSize: "22px",
            color: "rgba(232,236,244,0.55)",
            marginTop: "24px",
            lineHeight: 1.5,
          }}
        >
          Free demand forecasting for ecommerce — AI column mapping, confidence bands, inventory risk signals.
        </p>
      </div>
    ),
    { ...size },
  );
}
