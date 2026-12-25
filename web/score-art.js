import { t } from "./locale.js?v=10";

export async function paintScore(score) {
  const image = new Image();
  image.src = "/assets/portraits.webp";
  await Promise.all([image.decode(), document.fonts.ready]);
  const canvas = document.createElement("canvas");
  canvas.width = 1080;
  canvas.height = 890;
  const ctx = canvas.getContext("2d");
  const title = t("आवाज़ से हल किए", "Solved by ear", "અવાજથી ઉકેલ્યા");
  const heard = t("सही भाव", "Emotions matched", "સાચા ભાવ");
  const languages = t("भाषाएँ", "Languages", "ભાષાઓ");
  const value = score.solved + " / " + score.played;
  const matches = score.matches + " / " + score.voices;
  canvas.setAttribute("aria-label", [title, value, heard, matches, languages, score.languages].join(" · "));
  canvas.setAttribute("role", "img");
  ctx.fillStyle = "#090909";
  ctx.fillRect(0, 0, 1080, 890);
  ctx.drawImage(image, 0, 0, 1080, 360);
  const fade = ctx.createLinearGradient(0, 170, 0, 360);
  fade.addColorStop(0, "rgba(9,9,9,0)");
  fade.addColorStop(1, "#090909");
  ctx.fillStyle = fade;
  ctx.fillRect(0, 170, 1080, 190);
  function line(text, x, y, size, color = "#fff", weight = 600) {
    ctx.font = weight + " " + size + "px 'Inter Variable','Noto Sans Devanagari',sans-serif";
    ctx.fillStyle = color;
    ctx.fillText(text, x, y);
  }
  ctx.textAlign = "center";
  line(title, 540, 380, 54);
  line(value, 540, 570, 186);
  line(heard + "   " + matches + "      ·      " + languages + "   " + score.languages, 540, 670, 37, "#fff", 500);
  ctx.fillStyle = "#262626";
  ctx.fillRect(70, 738, 940, 2);
  ctx.textAlign = "left";
  line("Same Words", 70, 827, 48);
  ctx.textAlign = "right";
  line(location.host, 1010, 823, 33, "#999", 400);
  return canvas;
}
