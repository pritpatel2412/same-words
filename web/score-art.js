import { t } from "./locale.js?v=15";

export const SCORE_FORMATS = {
  feed: { w: 1200, h: 675, label: "X / LinkedIn" },
  square: { w: 1080, h: 1080, label: "Square" },
  story: { w: 1080, h: 1920, label: "IG Story" },
};

const FONT = "'Inter Variable','Noto Sans Devanagari','Noto Sans Gujarati',sans-serif";
const INK = "#090909";
const BODY = "#231a52";
const BODY_LIGHT = "#31256d";
const VIOLET = "#6a4cf5";
const BLUE = "#0099ff";
const WHITE = "#ffffff";
const SURFACE = "#141414";

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

function fillStroke(ctx, fill, stroke = INK, lw = 4) {
  ctx.fillStyle = fill;
  ctx.fill();
  if (lw > 0) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = lw;
    ctx.lineJoin = "round";
    ctx.stroke();
  }
}

function txt(ctx, s, x, y, size, color = WHITE, weight = 700, align = "left") {
  ctx.font = `${weight} ${size}px ${FONT}`;
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.textBaseline = "alphabetic";
  ctx.fillText(s, x, y);
}

function star4(ctx, cx, cy, r, fill) {
  ctx.save();
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const rad = i % 2 === 0 ? r : r * 0.3;
    const a = (i * Math.PI) / 4 - Math.PI / 2;
    const px = cx + Math.cos(a) * rad;
    const py = cy + Math.sin(a) * rad;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.restore();
}

function tileStamp(ctx, cx, cy, size, angle, label, bg, fg = WHITE) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(angle);
  rr(ctx, -size / 2 + 4, -size / 2 + 6, size, size, size * 0.22);
  ctx.fillStyle = "rgba(0,0,0,0.45)";
  ctx.fill();
  rr(ctx, -size / 2, -size / 2, size, size, size * 0.22);
  fillStroke(ctx, bg, INK, 4);
  txt(ctx, label, 0, size * 0.23, size * 0.62, fg, 800, "center");
  ctx.restore();
}

function waveMark(ctx, x, y, h, color = WHITE) {
  const f = [0.35, 0.65, 1, 0.56, 0.88, 0.6, 0.35];
  const bw = Math.max(3, Math.round(h * 0.12));
  const gap = Math.max(2, Math.round(h * 0.08));
  ctx.fillStyle = color;
  f.forEach((v, i) => {
    const bh = h * v;
    rr(ctx, x + i * (bw + gap), y + (h - bh) / 2, bw, bh, bw / 2);
    ctx.fill();
  });
  return f.length * (bw + gap) - gap;
}

function drawClaspAndStrap(ctx, slotX, slotY, topY) {
  // Strap coming from very top edge down to metal clasp
  ctx.save();
  const strapW = 86;
  ctx.fillStyle = BODY;
  ctx.fillRect(slotX - strapW / 2, topY, strapW, Math.max(20, slotY - 96 - topY));
  ctx.strokeStyle = INK;
  ctx.lineWidth = 4;
  ctx.strokeRect(slotX - strapW / 2, topY - 4, strapW, Math.max(24, slotY - 92 - topY));

  // Repeated rotated strap label
  ctx.save();
  ctx.beginPath();
  ctx.rect(slotX - strapW / 2, topY, strapW, Math.max(20, slotY - 96 - topY));
  ctx.clip();
  ctx.translate(slotX, (topY + slotY - 96) / 2);
  ctx.rotate(-Math.PI / 2);
  txt(ctx, "SAME WORDS · SAME WORDS · SAME WORDS", 0, 10, 20, "rgba(255,255,255,0.42)", 700, "center");
  ctx.restore();

  // Stitched fabric collar
  rr(ctx, slotX - 48, slotY - 122, 96, 30, 8);
  fillStroke(ctx, BODY_LIGHT, INK, 4);

  // Metal D-ring
  rr(ctx, slotX - 30, slotY - 96, 60, 22, 11);
  fillStroke(ctx, "#d4d4d8", INK, 4);

  // Metal swivel body
  rr(ctx, slotX - 18, slotY - 78, 36, 26, 8);
  fillStroke(ctx, "#a1a1aa", INK, 4);

  // Lobster hook loop threading into the badge slot
  ctx.beginPath();
  ctx.arc(slotX, slotY - 26, 26, Math.PI * 0.65, Math.PI * 2.15);
  ctx.lineWidth = 14;
  ctx.strokeStyle = INK;
  ctx.lineCap = "round";
  ctx.stroke();
  ctx.lineWidth = 7;
  ctx.strokeStyle = "#e4e4e7";
  ctx.stroke();

  // Snap gate bar
  ctx.beginPath();
  ctx.moveTo(slotX - 16, slotY - 46);
  ctx.lineTo(slotX + 8, slotY - 16);
  ctx.lineWidth = 5;
  ctx.strokeStyle = "#a1a1aa";
  ctx.stroke();
  ctx.restore();
}

function drawHook(ctx, slotX, slotY) {
  ctx.save();
  ctx.beginPath();
  ctx.arc(slotX, slotY - 22, 24, Math.PI * 0.65, Math.PI * 2.15);
  ctx.lineWidth = 14;
  ctx.strokeStyle = INK;
  ctx.lineCap = "round";
  ctx.stroke();
  ctx.lineWidth = 7;
  ctx.strokeStyle = "#e4e4e7";
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(slotX - 15, slotY - 40);
  ctx.lineTo(slotX + 8, slotY - 12);
  ctx.lineWidth = 5;
  ctx.strokeStyle = "#a1a1aa";
  ctx.stroke();
  ctx.restore();
}

function drawBadge(ctx, cx, cy, bw, bh, tilt, data) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(tilt);

  // Lanyard strap + clasp behind the top tab
  const slotY = -bh / 2 + 22;
  drawClaspAndStrap(ctx, 0, slotY, -bh * 1.1);

  // Hard offset poster shadow (physical sticker feel, zero mushy AI blur)
  ctx.save();
  ctx.translate(16, 20);
  rr(ctx, -bw / 2, -bh / 2, bw, bh, 38);
  ctx.fillStyle = "rgba(0,0,0,0.6)";
  ctx.fill();
  ctx.restore();

  // Die-cut top hanger tab protruding out of badge body
  rr(ctx, -bw * 0.19, -bh / 2 - 22, bw * 0.38, 52, 20);
  fillStroke(ctx, BODY, INK, 6);

  // Main badge body
  rr(ctx, -bw / 2, -bh / 2, bw, bh, 38);
  fillStroke(ctx, BODY, INK, 6);

  // Subtle flat top band highlight (geometric, not blurry)
  ctx.save();
  rr(ctx, -bw / 2 + 3, -bh / 2 + 3, bw - 6, bh - 6, 35);
  ctx.clip();
  ctx.fillStyle = BODY_LIGHT;
  ctx.beginPath();
  ctx.moveTo(-bw / 2, -bh / 2);
  ctx.lineTo(bw / 2, -bh / 2);
  ctx.lineTo(bw / 2, -bh / 2 + bh * 0.24);
  ctx.lineTo(-bw / 2, -bh / 2 + bh * 0.31);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // Punched slot cutout + lobster hook rendered ON TOP so it visibly threads through!
  rr(ctx, -bw * 0.085, -bh / 2 - 2, bw * 0.17, 22, 11);
  fillStroke(ctx, INK, INK, 0);
  drawHook(ctx, 0, slotY);

  // Brand lockup dynamically centered at top of badge
  const markSize = Math.round(bw * 0.056);
  ctx.font = `700 ${markSize}px ${FONT}`;
  const labelW = ctx.measureText("same words").width;
  const markGap = Math.round(bw * 0.022);
  const f = [0.35, 0.65, 1, 0.56, 0.88, 0.6, 0.35];
  const barW = Math.max(3, Math.round(markSize * 0.12));
  const barG = Math.max(2, Math.round(markSize * 0.08));
  const waveW = f.length * (barW + barG) - barG;
  const lockStart = -(waveW + markGap + labelW) / 2;
  const lockY = -bh / 2 + bh * 0.098;
  waveMark(ctx, lockStart, lockY - markSize * 0.72, markSize, WHITE);
  txt(ctx, "same words", lockStart + waveW + markGap, lockY, markSize, WHITE, 700, "left");

  // Badge display title
  txt(ctx, data.heading, 0, -bh / 2 + bh * 0.188, Math.round(bw * 0.092), WHITE, 800, "center");
  txt(ctx, data.tagline, 0, -bh / 2 + bh * 0.236, Math.round(bw * 0.036), "#7cd0ff", 700, "center");
  txt(ctx, data.submeta, 0, -bh / 2 + bh * 0.276, Math.round(bw * 0.027), "rgba(255,255,255,0.78)", 500, "center");

  // Crisp WHITE printed pass card cutout
  const cxW = bw * 0.86;
  const cxH = bh * 0.265;
  const cardTop = -bh / 2 + bh * 0.315;
  rr(ctx, -cxW / 2, cardTop, cxW, cxH, 24);
  fillStroke(ctx, WHITE, INK, 5);

  // Overlapping sticker pill tab on top of white cutout
  const tabW = bw * 0.38;
  const tabH = Math.round(bh * 0.056);
  rr(ctx, -tabW / 2, cardTop - tabH * 0.56, tabW, tabH, tabH / 2);
  fillStroke(ctx, BLUE, INK, 4.5);
  txt(ctx, data.badgeRole, 0, cardTop + tabH * 0.14, Math.round(bw * 0.033), WHITE, 800, "center");

  // Printed claim inside white card
  txt(ctx, data.claim, 0, cardTop + cxH * 0.38, Math.round(bw * 0.044), INK, 700, "center");

  // Horizontal divider rule
  ctx.fillStyle = "#d4d4d8";
  ctx.fillRect(-cxW * 0.43, cardTop + cxH * 0.50, cxW * 0.86, 3);

  // Big bold handle or score ratio inside white card
  txt(ctx, data.identity, 0, cardTop + cxH * 0.81, Math.round(bw * (data.identity.length > 14 ? 0.068 : 0.088)), BODY, 800, "center");

  // Bottom mini-scene: Marquee Evidence Lineup Box (inspired by claw box in reference!)
  const boxW = bw * 0.88;
  const boxH = bh * 0.315;
  const boxTop = bh / 2 - boxH - bh * 0.052;

  // Top marquee header tab
  const mTabW = bw * 0.56;
  const mTabH = Math.round(bh * 0.062);
  rr(ctx, -mTabW / 2, boxTop - mTabH * 0.72, mTabW, mTabH, 16);
  fillStroke(ctx, BLUE, INK, 5);
  txt(ctx, data.windowTitle, 0, boxTop - mTabH * 0.20, Math.round(bw * 0.032), WHITE, 800, "center");

  // Outer blue marquee frame
  rr(ctx, -boxW / 2, boxTop, boxW, boxH, 22);
  fillStroke(ctx, BLUE, INK, 5);

  // Inner dark stage bezel
  const padB = 14;
  rr(ctx, -boxW / 2 + padB, boxTop + padB, boxW - padB * 2, boxH - padB * 2, 14);
  fillStroke(ctx, SURFACE, INK, 4);

  // Marquee chase dots along top/bottom/sides of the frame
  const dotR = 3.5;
  const cols = 13;
  for (let i = 0; i <= cols; i++) {
    const dx = -boxW / 2 + 12 + ((boxW - 24) * i) / cols;
    ctx.fillStyle = i % 2 === 0 ? WHITE : "#7cd0ff";
    ctx.beginPath(); ctx.arc(dx, boxTop + 7, dotR, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(dx, boxTop + boxH - 7, dotR, 0, Math.PI * 2); ctx.fill();
  }
  const rows = 5;
  for (let i = 1; i < rows; i++) {
    const dy = boxTop + (boxH * i) / rows;
    ctx.fillStyle = i % 2 === 0 ? WHITE : "#7cd0ff";
    ctx.beginPath(); ctx.arc(-boxW / 2 + 7, dy, dotR, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(boxW / 2 - 7, dy, dotR, 0, Math.PI * 2); ctx.fill();
  }

  // Inside the dark evidence window: acoustic height lines + 3 suspect lineup tiles + crane/selector!
  const inX = -boxW / 2 + padB + 4;
  const inY = boxTop + padB + 4;
  const inW = boxW - (padB + 4) * 2;
  const inH = boxH - (padB + 4) * 2;

  // Height lines in dark booth
  ctx.strokeStyle = "rgba(255,255,255,0.08)";
  ctx.lineWidth = 2;
  for (let i = 1; i <= 4; i++) {
    const ly = inY + (inH * i) / 5;
    ctx.beginPath(); ctx.moveTo(inX + 8, ly); ctx.lineTo(inX + inW - 8, ly); ctx.stroke();
  }

  // Overhead rail + mechanical claw grabbing the win-% centerpiece tile (scaled cleanly to booth height!)
  const railY = inY + inH * 0.13;
  rr(ctx, inX + 10, railY - 3, inW - 20, Math.max(5, inH * 0.035), 4);
  fillStroke(ctx, "#d4d4d8", INK, 2.5);
  const trolleyW = Math.round(inW * 0.08);
  const trolleyH = Math.round(inH * 0.10);
  rr(ctx, -trolleyW / 2, railY, trolleyW, trolleyH, 4);
  fillStroke(ctx, "#d4d4d8", INK, 3);

  const heldSize = Math.round(Math.min(inW * 0.16, inH * 0.28));
  const heldY = inY + inH * 0.43;

  // Held centerpiece tile (drawn before pincer tips so claws visibly grip its sides!)
  ctx.save();
  ctx.translate(0, heldY);
  ctx.rotate(-0.04);
  rr(ctx, -heldSize / 2, -heldSize / 2, heldSize, heldSize, Math.round(heldSize * 0.2));
  fillStroke(ctx, VIOLET, INK, 3.5);
  txt(ctx, data.winPct, 0, heldSize * 0.14, Math.round(heldSize * 0.36), WHITE, 800, "center");
  ctx.restore();

  // Pincers reaching down and visibly hugging the held score tile
  ctx.strokeStyle = "#e4e4e7";
  ctx.lineWidth = Math.max(3.5, inW * 0.011);
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.beginPath();
  ctx.moveTo(-trolleyW * 0.3, railY + trolleyH);
  ctx.lineTo(-heldSize * 0.72, heldY - heldSize * 0.12);
  ctx.lineTo(-heldSize * 0.44, heldY + heldSize * 0.26);
  ctx.moveTo(trolleyW * 0.3, railY + trolleyH);
  ctx.lineTo(heldSize * 0.72, heldY - heldSize * 0.12);
  ctx.lineTo(heldSize * 0.44, heldY + heldSize * 0.26);
  ctx.stroke();

  // Bottom pile of crisp tactile suspect / evidence cards (spaced cleanly!)
  const ps = Math.round(Math.min(inW * 0.128, inH * 0.26));
  const pileY = inY + inH * 0.80;
  const pileSpecs = [
    [-inW * 0.38, -2, -0.14, "A", BLUE, WHITE],
    [-inW * 0.23, 4, 0.10, "?", WHITE, BODY],
    [-inW * 0.07, -1, -0.06, "B", VIOLET, WHITE],
    [inW * 0.08, 4, 0.08, "?", BLUE, WHITE],
    [inW * 0.24, -2, -0.09, "C", WHITE, BODY],
    [inW * 0.39, 3, 0.14, "♫", VIOLET, WHITE],
  ];
  for (const [ox, oy, ang, ch, bg, fg] of pileSpecs) {
    tileStamp(ctx, ox, pileY + oy, ps, ang, ch, bg, fg);
  }

  ctx.restore();
}

function drawCanvasBg(ctx, w, h) {
  ctx.fillStyle = INK;
  ctx.fillRect(0, 0, w, h);
  // Crisp flat dark navy-indigo radial depth (matches DESIGN.md obsidian tone, zero mush)
  const bg = ctx.createRadialGradient(w * 0.5, h * 0.45, 0, w * 0.5, h * 0.45, Math.max(w, h) * 0.78);
  bg.addColorStop(0, "#19152a");
  bg.addColorStop(0.65, "#0d0c14");
  bg.addColorStop(1, INK);
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);
}

function drawSwingLines(ctx, cx, cy, r) {
  ctx.save();
  ctx.strokeStyle = "rgba(255,255,255,0.16)";
  ctx.lineWidth = 3;
  ctx.lineCap = "round";
  ctx.beginPath(); ctx.arc(cx, cy, r, Math.PI * 0.84, Math.PI * 0.94); ctx.stroke();
  ctx.beginPath(); ctx.arc(cx, cy, r, Math.PI * 0.06, Math.PI * 0.16); ctx.stroke();
  ctx.restore();
}

export async function paintScore(score, format = "square", handle = "") {
  const { w, h } = SCORE_FORMATS[format] || SCORE_FORMATS.square;
  await document.fonts.ready;

  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");

  const ratio = score.played ? score.solved / score.played : 0;
  const winPct = Math.round(ratio * 100) + "%";
  const earPct = Math.round(100 * (score.voices ? score.matches / score.voices : 0)) + "%";
  const value = `${score.solved} / ${score.played}`;
  const matches = `${score.matches}/${score.voices}`;
  const identity = handle || t("गुप्त श्रोता", "Blind Listener", "અજ્ઞાત શ્રોતા");

  const data = {
    heading: t("आवाज़ से हल", "Voice Detective", "અવાજ ડિટેક્ટિવ"),
    tagline: t("सुनो · परखो · पकड़ो", "Listen. Tag. Accuse.", "સાંભળો · પારખો · પકડો"),
    submeta: `${matches} ${t("भाव", "emotions", "ભાવ")} · ${score.languages} ${t("भाषा", "lang", "ભાષા")} · ${earPct} ${t("सटीक", "ear", "ચોકસાઈ")}`,
    badgeRole: t("सत्यापित स्कोर", "VERIFIED PASS", "ચકાસાયેલ પાસ"),
    claim: t(`मैंने ${value} मामले सिर्फ़ आवाज़ से हल किए!`, `I solved ${value} cases by ear alone!`, `મેં ${value} કેસ ફક્ત અવાજથી ઉકેલ્યા!`),
    identity,
    windowTitle: t("संदिग्ध लाइनअप", "LINEUP EVIDENCE", "શંકાસ્પદ લાઇનઅપ"),
    winPct,
  };

  canvas.setAttribute("aria-label", [data.heading, data.claim, data.submeta, identity].join(" · "));
  canvas.setAttribute("role", "img");

  drawCanvasBg(ctx, w, h);

  if (format === "feed") {
    // 1200×675: Tilted lanyard badge on left + bold editorial sticker poster on right
    drawSwingLines(ctx, 355, 340, 290);
    tileStamp(ctx, 76, 300, 62, -0.22, "?", BLUE, WHITE);
    star4(ctx, 130, 128, 18, "#7cd0ff");
    star4(ctx, 608, 165, 16, VIOLET);
    star4(ctx, 108, 560, 14, VIOLET);

    drawBadge(ctx, 355, 382, 370, 500, -0.075, data);

    // Right side bold graphic lockup (zero glassmorphism!)
    const rx = 640;
    rr(ctx, rx, 98, 224, 40, 20);
    fillStroke(ctx, VIOLET, INK, 4);
    txt(ctx, t("ब्लाइंड वॉइस टेस्ट", "BLIND VOICE TEST", "બ્લાઇન્ડ વૉઇસ ટેસ્ટ"), rx + 112, 125, 17, WHITE, 800, "center");

    txt(ctx, value, rx, 268, 144, WHITE, 800);
    txt(ctx, t("आवाज़ से हल किए गए मामले", "cases solved by ear alone.", "કેસ ફક્ત અવાજથી ઉકેલ્યા."), rx, 326, 32, "rgba(255,255,255,0.85)", 600);

    // 3 tactile sticker chips
    const chips = [
      [matches, t("सही भाव", "Emotions", "સાચા ભાવ"), WHITE, INK],
      [String(score.languages), t("भाषाएँ", "Languages", "ભાષાઓ"), BLUE, WHITE],
      [earPct, t("सटीकता", "Ear accuracy", "ચોકસાઈ"), VIOLET, WHITE],
    ];
    chips.forEach(([big, lbl, bg, fg], i) => {
      const cx = rx + i * 168;
      rr(ctx, cx, 372, 152, 98, 18);
      fillStroke(ctx, bg, INK, 4);
      txt(ctx, big, cx + 76, 424, 38, fg, 800, "center");
      txt(ctx, lbl, cx + 76, 452, 16, fg === INK ? BODY : "rgba(255,255,255,0.88)", 700, "center");
    });

    // Bottom URL pill
    rr(ctx, rx, 514, 490, 62, 31);
    fillStroke(ctx, WHITE, INK, 4);
    txt(ctx, t("चुनौती स्वीकारें → ", "Beat my ear → ", "પડકારો → ") + location.host, rx + 245, 554, 22, INK, 800, "center");
    star4(ctx, 1126, 122, 22, BLUE);
    tileStamp(ctx, 1148, 412, 48, 0.22, "A", VIOLET, WHITE);
  } else if (format === "square") {
    // 1080×1080: Full iconic hanging tilted lanyard badge centered like reference!
    drawSwingLines(ctx, 540, 560, 440);
    tileStamp(ctx, 122, 438, 92, -0.22, "?", BLUE, WHITE);
    tileStamp(ctx, 964, 424, 88, 0.18, "A", WHITE, BODY);
    tileStamp(ctx, 948, 868, 76, -0.14, "B", VIOLET, WHITE);
    star4(ctx, 146, 194, 24, "#7cd0ff");
    star4(ctx, 934, 212, 26, VIOLET);
    star4(ctx, 158, 818, 22, BLUE);

    drawBadge(ctx, 540, 608, 600, 810, -0.075, data);
    txt(ctx, location.host, 540, 1054, 20, "rgba(255,255,255,0.52)", 600, "center");
  } else {
    // 1080×1920 IG Story: Dramatic long woven strap dangling down to giant tilted badge!
    drawSwingLines(ctx, 540, 960, 480);
    tileStamp(ctx, 122, 650, 98, -0.22, "?", BLUE, WHITE);
    tileStamp(ctx, 956, 610, 96, 0.2, "A", WHITE, BODY);
    tileStamp(ctx, 134, 1360, 86, 0.16, "C", VIOLET, WHITE);
    tileStamp(ctx, 946, 1290, 92, -0.18, "B", BLUE, WHITE);
    star4(ctx, 168, 340, 28, "#7cd0ff");
    star4(ctx, 912, 310, 32, VIOLET);
    star4(ctx, 920, 1540, 26, "#7cd0ff");
    star4(ctx, 180, 1580, 22, BLUE);

    drawBadge(ctx, 540, 955, 700, 950, -0.07, data);

    // Story bottom swipe-up / link pill
    rr(ctx, 190, 1560, 700, 104, 52);
    fillStroke(ctx, WHITE, INK, 5);
    txt(ctx, t("चुनौती लें → ", "Beat my ear → ", "પડકારો → ") + location.host, 540, 1624, 32, INK, 800, "center");
    txt(ctx, t("AI आवाज़ें · 3 संदिग्ध · एक ही वाक्य", "AI voices · 3 suspects · identical words", "AI અવાજો · ૩ શંકાસ્પદ · એક જ વાક્ય"), 540, 1732, 26, "rgba(255,255,255,0.62)", 600, "center");
  }
  return canvas;
}
