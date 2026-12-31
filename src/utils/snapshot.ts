import { ChatMessage } from "../types";

export function createWorkspaceSnapshotDataUrl(
  messages: ChatMessage[],
  memoryCount: number,
  activeApp: string
): string {
  const canvas = document.createElement("canvas");
  canvas.width = 1280;
  canvas.height = 720;
  const ctx = canvas.getContext("2d");
  if (!ctx) return "";

  // Background
  ctx.fillStyle = "#F7F7F5";
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // Outer card frame
  ctx.fillStyle = "#FFFFFF";
  ctx.strokeStyle = "#E4E4E0";
  ctx.lineWidth = 2;
  ctx.fillRect(48, 48, 1184, 624);
  ctx.strokeRect(48, 48, 1184, 624);

  // Top bar divider
  ctx.strokeStyle = "#E4E4E0";
  ctx.beginPath();
  ctx.moveTo(48, 124);
  ctx.lineTo(1232, 124);
  ctx.stroke();

  // Brand title
  ctx.fillStyle = "#18181B";
  ctx.font = "700 28px 'Plus Jakarta Sans', system-ui, sans-serif";
  ctx.fillText("Saathi Workspace Snapshot", 88, 96);

  // Timestamp metadata
  const nowStr = new Date().toLocaleString("en-IN", {
    weekday: "short",
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  });
  ctx.fillStyle = "#71717A";
  ctx.font = "500 16px 'JetBrains Mono', monospace";
  ctx.textAlign = "right";
  ctx.fillText(`${nowStr}  ·  ${activeApp}  ·  ${memoryCount} facts`, 1192, 93);
  ctx.textAlign = "left";

  // Transcript summary
  ctx.fillStyle = "#52525B";
  ctx.font = "600 14px 'Plus Jakarta Sans', system-ui, sans-serif";
  ctx.fillText("RECENT CONVERSATION", 88, 174);

  const recent = messages.slice(-6);
  let y = 216;
  const maxLineWidth = 1040;

  if (recent.length === 0) {
    ctx.fillStyle = "#71717A";
    ctx.font = "400 20px 'Plus Jakarta Sans', system-ui, sans-serif";
    ctx.fillText("No conversation messages yet.", 88, y);
  } else {
    for (const msg of recent) {
      if (y > 610) break;
      const speaker = msg.role === "user" ? "Aap" : "Saathi";
      ctx.fillStyle = msg.role === "user" ? "#18181B" : "#1D4ED8";
      ctx.font = "700 16px 'Plus Jakarta Sans', system-ui, sans-serif";
      ctx.fillText(`${speaker} (${msg.timestamp})`, 88, y);
      y += 28;

      ctx.fillStyle = "#27272A";
      ctx.font = "400 18px 'Plus Jakarta Sans', system-ui, sans-serif";
      const words = msg.text.replace(/\s+/g, " ").trim().split(" ");
      let line = "";
      let linesDrawn = 0;

      for (const word of words) {
        const testLine = line ? `${line} ${word}` : word;
        if (ctx.measureText(testLine).width > maxLineWidth && line) {
          ctx.fillText(line, 88, y);
          line = word;
          y += 25;
          linesDrawn += 1;
          if (linesDrawn >= 2) {
            line = `${line.slice(0, 70)}...`;
            break;
          }
        } else {
          line = testLine;
        }
      }
      if (line && y <= 630) {
        ctx.fillText(line, 88, y);
        y += 34;
      }
    }
  }

  return canvas.toDataURL("image/png");
}

export function triggerDownload(url: string, filename: string) {
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}
