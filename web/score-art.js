import { t } from "./locale.js?v=15";

export const SCORE_FORMATS = {
  feed: { w: 1200, h: 675, label: "X / LinkedIn" },
  square: { w: 1080, h: 1080, label: "Square" },
  story: { w: 1080, h: 1920, label: "IG Story" },
};

const FONT = "'Inter Variable','Noto Sans Devanagari','Noto Sans Gujarati',sans-serif";
const txt = (ctx, s, x, y, size, color = "#fff", weight = 600, align = "left") => {
  ctx.font = `${weight} ${size}px ${FONT}`;
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.fillText(s, x, y);
};

function rrect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

function drawWaveMark(ctx, x, y, h, color = "#fff") {
  const heights = [0.34, 0.62, 1, 0.56, 0.88, 0.62, 0.34];
  const bw = Math.max(3, Math.round(h * 0.12));
  const gap = Math.max(2, Math.round(h * 0.08));
  ctx.fillStyle = color;
  heights.forEach((f, i) => {
    const bh = h * f;
    rrect(ctx, x + i * (bw + gap), y + (h - bh) / 2, bw, bh, bw / 2);
    ctx.fill();
  });
  return heights.length * (bw + gap) - gap;
}

function drawBackdrop(ctx, w, h, image) {
  ctx.fillStyle = "#090909";
  ctx.fillRect(0, 0, w, h);

  // Scarce ambient aurora spotlights (DESIGN.md palette)
  const g1 = ctx.createRadialGradient(w * 0.86, h * 0.92, 0, w * 0.86, h * 0.92, Math.max(w, h) * 0.72);
  g1.addColorStop(0, "rgba(212, 77, 240, 0.42)");
  g1.addColorStop(0.45, "rgba(106, 76, 245, 0.28)");
  g1.addColorStop(1, "rgba(9, 9, 9, 0)");
  ctx.fillStyle = g1;
  ctx.fillRect(0, 0, w, h);

  const g2 = ctx.createRadialGradient(w * 0.12, h * 0.08, 0, w * 0.12, h * 0.08, Math.max(w, h) * 0.55);
  g2.addColorStop(0, "rgba(0, 153, 255, 0.24)");
  g2.addColorStop(0.55, "rgba(106, 76, 245, 0.08)");
  g2.addColorStop(1, "rgba(9, 9, 9, 0)");
  ctx.fillStyle = g2;
  ctx.fillRect(0, 0, w, h);

  // Masked suspect portraits backdrop
  ctx.save();
  ctx.globalAlpha = 0.28;
  const imgH = Math.max(h * 0.52, w * 0.34);
  const scale = Math.max(w / image.naturalWidth, imgH / image.naturalHeight);
  const dw = image.naturalWidth * scale;
  const dh = image.naturalHeight * scale;
  ctx.drawImage(image, (w - dw) / 2, 0, dw, dh);
  ctx.restore();

  const fade = ctx.createLinearGradient(0, 0, 0, Math.min(h * 0.65, imgH + 120));
  fade.addColorStop(0, "rgba(9, 9, 9, 0.22)");
  fade.addColorStop(0.75, "rgba(9, 9, 9, 0.90)");
  fade.addColorStop(1, "#090909");
  ctx.fillStyle = fade;
  ctx.fillRect(0, 0, w, h);

  // Subtle deterministic film grain specks
  ctx.fillStyle = "rgba(255,255,255,0.032)";
  let seed = 1337;
  for (let i = 0; i < 160; i++) {
    seed = (seed * 16807) % 2147483647;
    const gx = (seed % w);
    seed = (seed * 16807) % 2147483647;
    const gy = (seed % h);
    ctx.fillRect(gx, gy, 2, 2);
  }
}

function drawRing(ctx, cx, cy, r, lineW, ratio) {
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.strokeStyle = "rgba(255,255,255,0.09)";
  ctx.lineWidth = lineW;
  ctx.stroke();

  if (ratio > 0) {
    const grad = ctx.createLinearGradient(cx - r, cy - r, cx + r, cy + r);
    grad.addColorStop(0, "#0099ff");
    grad.addColorStop(0.55, "#6a4cf5");
    grad.addColorStop(1, "#d44df0");
    ctx.beginPath();
    ctx.arc(cx, cy, r, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * Math.min(1, ratio));
    ctx.strokeStyle = grad;
    ctx.lineWidth = lineW;
    ctx.lineCap = "round";
    ctx.stroke();
  }
  ctx.restore();
}

function drawSoundStrip(ctx, x, y, w, h, seedNum) {
  const count = Math.floor(w / 11);
  const gap = w / count;
  for (let i = 0; i < count; i++) {
    const wave = Math.abs(Math.sin((i + seedNum) * 0.43) * Math.cos((i + 3) * 0.19));
    const bh = Math.max(6, h * (0.2 + 0.8 * wave));
    const tNorm = i / Math.max(1, count - 1);
    ctx.fillStyle = tNorm < 0.35
      ? "rgba(0, 153, 255, 0.55)"
      : tNorm < 0.72
        ? "rgba(106, 76, 245, 0.65)"
        : "rgba(212, 77, 240, 0.55)";
    rrect(ctx, x + i * gap, y + (h - bh) / 2, Math.max(4, gap * 0.48), bh, 3);
    ctx.fill();
  }
}

function drawStatTile(ctx, x, y, w, h, label, value, accent = "#fff") {
  ctx.save();
  rrect(ctx, x, y, w, h, 22);
  ctx.fillStyle = "rgba(255,255,255,0.04)";
  ctx.fill();
  ctx.strokeStyle = "rgba(255,255,255,0.10)";
  ctx.lineWidth = 1.5;
  ctx.stroke();
  txt(ctx, label, x + w / 2, y + h * 0.36, Math.round(h * 0.16), "#a3a3a3", 500, "center");
  txt(ctx, value, x + w / 2, y + h * 0.74, Math.round(h * 0.34), accent, 650, "center");
  ctx.restore();
}

function drawBadge(ctx, text, x, y, size, align = "right") {
  ctx.font = `600 ${size}px ${FONT}`;
  const padX = Math.round(size * 0.9);
  const bw = ctx.measureText(text).width + padX * 2;
  const bh = Math.round(size * 2.05);
  const bx = align === "right" ? x - bw : align === "center" ? x - bw / 2 : x;
  rrect(ctx, bx, y, bw, bh, bh / 2);
  ctx.fillStyle = "rgba(255,255,255,0.08)";
  ctx.fill();
  ctx.strokeStyle = "rgba(255,255,255,0.18)";
  ctx.lineWidth = 1.5;
  ctx.stroke();
  txt(ctx, text, bx + bw / 2, y + bh * 0.66, size, "#fff", 600, "center");
}

function drawGlassFrame(ctx, x, y, w, h, r) {
  ctx.save();
  rrect(ctx, x, y, w, h, r);
  ctx.fillStyle = "rgba(18, 18, 22, 0.74)";
  ctx.fill();
  ctx.strokeStyle = "rgba(255, 255, 255, 0.11)";
  ctx.lineWidth = 2;
  ctx.stroke();
  const topGlow = ctx.createLinearGradient(x, y, x + w, y);
  topGlow.addColorStop(0, "rgba(0,153,255,0)");
  topGlow.addColorStop(0.5, "rgba(255,255,255,0.28)");
  topGlow.addColorStop(1, "rgba(212,77,240,0)");
  ctx.beginPath();
  ctx.moveTo(x + r, y + 1);
  ctx.lineTo(x + w - r, y + 1);
  ctx.strokeStyle = topGlow;
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.restore();
}

export async function paintScore(score, format = "feed", handle = "") {
  const { w, h } = SCORE_FORMATS[format] || SCORE_FORMATS.feed;
  const image = new Image();
  image.src = "/assets/portraits.webp";
  await Promise.all([image.decode(), document.fonts.ready]);

  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");

  const title = t("आवाज़ से हल किए", "SOLVED BY EAR", "અવાજથી ઉકેલ્યા");
  const heardLbl = t("सही भाव", "EMOTIONS", "સાચા ભાવ");
  const langLbl = t("भाषाएँ", "LANGUAGES", "ભાષાઓ");
  const accLbl = t("सटीकता", "EAR ACCURACY", "ચોકસાઈ");
  const value = `${score.solved} / ${score.played}`;
  const matches = `${score.matches}/${score.voices}`;
  const solveRatio = score.played ? score.solved / score.played : 0;
  const earPct = Math.round(100 * (score.voices ? score.matches / score.voices : 0)) + "%";
  const seed = score.solved * 7 + score.matches * 3 + score.played;
  const tag = handle ? handle : t("AI आवाज़ें · अंधा परीक्षण", "AI voices · blind test", "AI અવાજો · અંધ પરીક્ષણ");

  canvas.setAttribute("aria-label", [title, value, heardLbl, matches, langLbl, score.languages, accLbl, earPct].join(" · "));
  canvas.setAttribute("role", "img");

  drawBackdrop(ctx, w, h, image);

  if (format === "feed") {
    const pad = 44;
    drawGlassFrame(ctx, pad, pad, w - pad * 2, h - pad * 2, 34);
    const mw = drawWaveMark(ctx, 88, 86, 36);
    txt(ctx, "Same Words", 88 + mw + 16, 114, 30, "#fff", 700);
    drawBadge(ctx, tag, w - 88, 82, 20, "right");

    // Left hero metric
    txt(ctx, title, 88, 224, 24, "#a3a3a3", 600);
    txt(ctx, value, 88, 376, 148, "#fff", 700);
    drawSoundStrip(ctx, 88, 412, 540, 44, seed);

    // Right precision accuracy ring
    drawRing(ctx, 895, 318, 128, 22, solveRatio);
    txt(ctx, Math.round(solveRatio * 100) + "%", 895, 338, 66, "#fff", 700, "center");
    txt(ctx, t("जीत दर", "WIN RATE", "જીત દર"), 895, 378, 19, "#a3a3a3", 600, "center");

    // 3 stat tiles
    const ty = 486, th = 96, tw = 224;
    drawStatTile(ctx, 88, ty, tw, th, heardLbl, matches);
    drawStatTile(ctx, 88 + tw + 16, ty, tw, th, langLbl, String(score.languages));
    drawStatTile(ctx, 88 + (tw + 16) * 2, ty, tw, th, accLbl, earPct, "#7cd0ff");

    txt(ctx, location.host, w - 88, 544, 26, "#fff", 600, "right");
    txt(ctx, t("मुझे चुनौती दें →", "Beat my ear →", "મને પડકારો →"), w - 88, 514, 20, "#a3a3a3", 500, "right");
  } else if (format === "square") {
    const pad = 54;
    drawGlassFrame(ctx, pad, pad, w - pad * 2, h - pad * 2, 42);
    const mw = drawWaveMark(ctx, 108, 108, 40);
    txt(ctx, "Same Words", 108 + mw + 18, 138, 34, "#fff", 700);
    drawBadge(ctx, tag, w - 108, 104, 22, "right");

    drawRing(ctx, 540, 392, 162, 26, solveRatio);
    txt(ctx, value, 540, 412, 92, "#fff", 700, "center");
    txt(ctx, title, 540, 466, 22, "#a3a3a3", 600, "center");

    drawSoundStrip(ctx, 140, 600, 800, 56, seed);

    const ty = 708, th = 148, tw = 272;
    drawStatTile(ctx, 108, ty, tw, th, heardLbl, matches);
    drawStatTile(ctx, 108 + tw + 24, ty, tw, th, langLbl, String(score.languages));
    drawStatTile(ctx, 108 + (tw + 24) * 2, ty, tw, th, accLbl, earPct, "#7cd0ff");

    ctx.fillStyle = "rgba(255,255,255,0.1)";
    ctx.fillRect(108, 906, 864, 1.5);
    txt(ctx, t("क्या आप मेरा स्कोर हरा सकते हैं?", "Can you beat my score?", "શું તમે મારો સ્કોર હરાવી શકશો?"), 108, 962, 26, "#a3a3a3", 500);
    txt(ctx, location.host, w - 108, 962, 28, "#fff", 600, "right");
  } else {
    // IG Story 1080×1920
    const pad = 64;
    drawGlassFrame(ctx, pad, 120, w - pad * 2, h - 240, 52);
    const mw = drawWaveMark(ctx, 128, 200, 48);
    txt(ctx, "Same Words", 128 + mw + 20, 236, 40, "#fff", 700);
    drawBadge(ctx, tag, 540, 316, 26, "center");

    drawRing(ctx, 540, 690, 228, 34, solveRatio);
    txt(ctx, Math.round(solveRatio * 100) + "%", 540, 720, 124, "#fff", 700, "center");
    txt(ctx, title, 540, 788, 28, "#a3a3a3", 600, "center");

    txt(ctx, value, 540, 1044, 138, "#fff", 700, "center");
    drawSoundStrip(ctx, 150, 1110, 780, 64, seed);

    const tw = 264, th = 190, ty = 1240;
    drawStatTile(ctx, 120, ty, tw, th, heardLbl, matches);
    drawStatTile(ctx, 120 + tw + 24, ty, tw, th, langLbl, String(score.languages));
    drawStatTile(ctx, 120 + (tw + 24) * 2, ty, tw, th, accLbl, earPct, "#7cd0ff");

    txt(ctx, t("सिर्फ़ आवाज़ से पहचानें", "Three suspects. Identical words.", "ફક્ત અવાજથી ઓળખો"), 540, 1560, 34, "#a3a3a3", 500, "center");
    drawBadge(ctx, location.host, 540, 1612, 30, "center");
    txt(ctx, t("AI आवाज़ें · अंधा परीक्षण", "AI voices · blind perception test", "AI અવાજો · અંધ પરીક્ષણ"), 540, 1732, 22, "#777", 500, "center");
  }
  return canvas;
}
