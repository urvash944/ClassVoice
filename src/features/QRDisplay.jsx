import { useState, useEffect } from "react";
import { QRCodeSVG } from "qrcode.react";

export default function QRDisplay({ code }) {
  const [joinUrl, setJoinUrl] = useState("");

  useEffect(() => {
    // Use deployed domain automatically
    const url = `${window.location.origin}/join/${code}`;

    setJoinUrl(url);
    console.log("QR Code URL:", url);
  }, [code]);

  if (!joinUrl) return null;

  const displayURL = new URL(joinUrl).host;

  return (
    <div style={{ textAlign: "center", padding: "16px 0" }}>
      <QRCodeSVG
        value={joinUrl}
        size={180}
        bgColor="#FFFFFF"
        fgColor="#4A3F35"
        level="M"
        style={{
          borderRadius: 12,
          padding: 12,
          background: "#fff"
        }}
      />

      <p style={{ marginTop: 10, fontSize: 13 }}>
        Scan or share code:
      </p>

      <div
        style={{
          fontSize: 30,
          fontWeight: 800,
          letterSpacing: 8,
          color: "var(--accent)",
          marginTop: 4
        }}
      >
        {code}
      </div>

      <p style={{ marginTop: 8, fontSize: 12, opacity: 0.7 }}>
        or visit:
        <code
          style={{
            background: "#f0f0f0",
            padding: "4px 8px",
            borderRadius: 4,
            fontFamily: "monospace",
            marginLeft: 6
          }}
        >
          {displayURL}
        </code>
      </p>
    </div>
  );
}
