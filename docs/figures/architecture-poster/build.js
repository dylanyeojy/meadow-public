// Builds the Meadow poster architecture diagram as an editable PowerPoint
// (every box, label, arrow and logo a separate element), for import into Canva.
// Coordinates are in points on a 1280 x 720 canvas (1 px = 1 pt).
const pptxgen = require("pptxgenjs");
const sharp = require("sharp");
const path = require("path");

const ROOT = "C:/Users/Dylan/Documents/Sunway University/Year 3 Sem 2/Capstone Project 2/Meadow App";
const FIG = ROOT + "/docs/figures/architecture-poster";
const OUT = FIG + "/meadow-architecture.pptx";
const DESIGN = ROOT + "/.claude/design/meadow-mental-wellness-app/screens/6-8 Daily Check-In.png";

const C = {
  sand: "F4F1EA", surface: "FDFCF9", sage: "6E9C7C", sageDeep: "4C7A5C", sageFill: "E6EFE4",
  forest: "2E4636", crisis: "3A5A45", ochreFill: "F3E7CF", ochreBorder: "E6D3A8", ochreInk: "6B4E1E",
  ink: "33322E", muted: "77746C", border: "E6E3DC", crisisBody: "DCE7DB",
  appZone: "EAF1EB", serverZone: "F8F2E7", serverDash: "DCC69E", aiZone: "F2F1EE", dataZone: "EEF7F2",
  backendBorder: "E2C58F", greenBorder: "9CC2A8", bezel: "1E1F1D",
};
const FONT = "Plus Jakarta Sans";
const I = (pt) => pt / 72; // points to inches

const ICONS = {
  server: ["C99A4E", '<rect x="3" y="3" width="18" height="7" rx="2"/><rect x="3" y="14" width="18" height="7" rx="2"/><path d="M7 6.5h.01M7 17.5h.01"/>'],
  cpu: ["4C7A5C", '<rect x="5" y="5" width="14" height="14" rx="2"/><rect x="9" y="9" width="6" height="6"/><path d="M9 2v3M15 2v3M9 19v3M15 19v3M2 9h3M2 15h3M19 9h3M19 15h3"/>'],
  shield: ["4C7A5C", '<path d="M12 3l7 3v5c0 4.5-3 8.3-7 10-4-1.7-7-5.5-7-10V6l7-3z"/><path d="M9 12l2 2 4-4"/>'],
  lock: ["4C7A5C", '<rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 018 0v4"/><path d="M12 15v2"/>'],
  db: ["4C7A5C", '<ellipse cx="12" cy="5" rx="8" ry="3"/><path d="M4 5v14c0 1.7 3.6 3 8 3s8-1.3 8-3V5"/><path d="M4 12c0 1.7 3.6 3 8 3s8-1.3 8-3"/>'],
  sprout: ["FDFCF9", '<path d="M12 21V10"/><path d="M12 21c0-3.5 1.4-6.4 4.5-8.4"/><path d="M12 21c0-3.5-1.4-6.4-4.5-8.4"/><path d="M12 21c1-2.4 3-3.8 6-4.4"/><path d="M12 21c-1-2.4-3-3.8-6-4.4"/>'],
};

async function iconPng(name) {
  const [color, body] = ICONS[name];
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="256" height="256" fill="none" stroke="#${color}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${body}</svg>`;
  const buf = await sharp(Buffer.from(svg)).png().toBuffer();
  return "image/png;base64," + buf.toString("base64");
}

async function screenPng() {
  // Screen 6 from the design, inside the phone frame, corners rounded
  const w = 796, h = 1742, r = 92;
  const mask = Buffer.from(`<svg width="${w}" height="${h}"><rect width="${w}" height="${h}" rx="${r}" ry="${r}" fill="#fff"/></svg>`);
  const buf = await sharp(DESIGN).extract({ left: 4, top: 74, width: w, height: h })
    .composite([{ input: mask, blend: "dest-in" }]).png().toBuffer();
  return "image/png;base64," + buf.toString("base64");
}

(async () => {
  const pres = new pptxgen();
  pres.defineLayout({ name: "DIAGRAM_16x9", width: I(1280), height: I(720) });
  pres.layout = "DIAGRAM_16x9";
  pres.title = "Meadow architecture";
  const s = pres.addSlide();
  s.background = { color: "FFFFFF" };

  const box = (name, x, y, w, h, fill, o = {}) => s.addShape(pres.shapes.ROUNDED_RECTANGLE, {
    objectName: name, x: I(x), y: I(y), w: I(w), h: I(h), rectRadius: I(o.r ?? 14),
    fill: { color: fill }, line: o.line ? { color: o.line, width: o.lw ?? 1.25, dashType: o.dash ?? "solid" } : { type: "none" },
  });
  const text = (name, str, x, y, w, h, o = {}) => s.addText(str, {
    objectName: name, isTextBox: true, x: I(x), y: I(y), w: I(w), h: I(h), margin: 0,
    fontFace: FONT, fontSize: o.size ?? 14, bold: o.bold ?? false, color: o.color ?? C.ink,
    align: o.align ?? "left", valign: o.valign ?? "middle", lineSpacingMultiple: o.ls,
  });
  const badge = (name, n, x, y, d = 20, fill = C.forest) => s.addText(String(n), {
    objectName: name, shape: pres.shapes.OVAL, x: I(x), y: I(y), w: I(d), h: I(d), margin: 0,
    fill: { color: fill }, line: { type: "none" }, fontFace: FONT, fontSize: Math.round(d * 0.55), bold: true,
    color: "FFFFFF", align: "center", valign: "middle",
  });
  const arrow = (name, x1, y1, x2, y2, o = {}) => s.addShape(pres.shapes.LINE, {
    objectName: name, x: I(Math.min(x1, x2)), y: I(Math.min(y1, y2)), w: I(Math.abs(x2 - x1)), h: I(Math.abs(y2 - y1)),
    flipH: x2 < x1, flipV: y2 < y1,
    line: { color: o.color ?? C.forest, width: 2, dashType: o.dash ?? "solid", endArrowType: "triangle" },
  });
  const img = (name, data, x, y, w, h) => s.addImage({ objectName: name, data, x: I(x), y: I(y), w: I(w), h: I(h) });
  const file = (name, p, x, y, w, h) => s.addImage({ objectName: name, path: p, x: I(x), y: I(y), w: I(w), h: I(h) });

  const icon = {};
  for (const k of Object.keys(ICONS)) icon[k] = await iconPng(k);

  // ===== Zones =====
  box("Zone: app", 24, 24, 220, 476, C.appZone, { r: 20 });
  box("Zone: cloud server", 334, 24, 420, 476, C.serverZone, { r: 20, line: C.serverDash, lw: 1.5, dash: "dash" });
  box("Zone: OpenAI", 844, 24, 412, 130, C.aiZone, { r: 20 });
  box("Zone: Supabase", 24, 560, 730, 136, C.dataZone, { r: 20 });

  // ===== App =====
  box("Meadow logo tile", 40, 40, 36, 36, C.sage, { r: 10 });
  img("Meadow logo sprout", icon.sprout, 48, 47, 20, 20);
  text("App title", "Meadow app", 86, 38, 150, 22, { size: 18, bold: true });
  text("App subtitle", "React Native (Expo)", 86, 60, 150, 18, { size: 12, color: C.muted });
  box("Phone bezel", 49, 94, 170, 370, C.bezel, { r: 28 });
  img("Phone screen: daily check-in", await screenPng(), 55, 100, 158, 346);

  // ===== Cloud server =====
  file("IP ServerOne logo", FIG + "/logos/ipserverone.png", 352, 40, 36, 36);
  text("Server title", "Cloud server", 398, 38, 300, 22, { size: 18, bold: true });
  text("Server subtitle", "IP ServerOne", 398, 60, 300, 18, { size: 12, color: C.muted });

  box("Backend box", 352, 92, 384, 250, C.surface, { line: C.backendBorder });
  img("Backend icon", icon.server, 370, 108, 24, 24);
  text("Backend title", "FastAPI backend", 404, 107, 300, 26, { size: 18, bold: true });
  const steps = ["Receive the check-in", "Save it", "Classify the journal", "Choose the path",
    "Write the response", "Send it back", "Update memory"];
  steps.forEach((t, i) => {
    const y = 146 + i * 27;
    const core = i === 3;
    badge(`Step ${i + 1} badge`, i + 1, 372, y, 20, core ? C.sage : C.forest);
    text(`Step ${i + 1} text`, t, 402, y - 2, 300, 24, { size: 15, bold: core, color: core ? C.forest : C.ink });
  });

  box("Classifier box", 352, 404, 214, 80, C.surface, { line: C.greenBorder });
  img("Classifier icon", icon.cpu, 366, 420, 24, 24);
  text("Classifier title", "MentalBERT", 400, 418, 150, 24, { size: 17, bold: true });
  text("Classifier subtitle", "Fine-tuned classifier", 366, 452, 190, 20, { size: 13, color: C.muted });

  // ===== OpenAI =====
  file("OpenAI blossom", path.join(__dirname, "img/openai-blossom.png"), 864, 44, 36, 36);
  file("OpenAI wordmark", path.join(__dirname, "img/openai-wordmark.png"), 910, 48, 104, 28);
  text("OpenAI model", "gpt-4o-mini, the student's own key", 864, 96, 380, 22, { size: 14 });
  text("OpenAI role", "Writes the words, never picks the path", 864, 118, 380, 20, { size: 13, color: C.muted });

  // ===== Safety core =====
  box("Safety panel", 844, 184, 412, 512, "FFFFFF", { r: 16, line: C.greenBorder, lw: 1.5 });
  img("Safety icon", icon.shield, 862, 202, 24, 24);
  text("Safety title", "Safety core", 896, 200, 330, 28, { size: 18, bold: true });
  box("Distress formula box", 862, 242, 376, 34, C.sand, { r: 10 });
  s.addText([
    { text: "Distress", options: { bold: true } },
    { text: " = mean of (6 \u2212 rating) over the four ratings" },
  ], { objectName: "Distress formula", isTextBox: true, x: I(876), y: I(242), w: I(356), h: I(34), margin: 0,
    fontFace: FONT, fontSize: 13, color: C.ink, valign: "middle" });

  const card = (name, y, h, fill, line, title, titleColor, cond, condColor, condH, then, thenColor) => {
    box(`${name} card`, 862, y, 376, h, fill, { r: 12, line });
    text(`${name} title`, title, 878, y + 12, 340, 24, { size: 17, bold: true, color: titleColor });
    text(`${name} condition`, cond, 878, y + 40, 346, condH, { size: 13, color: condColor, valign: "top" });
    text(`${name} outcome`, then, 878, y + 44 + condH, 346, h - 54 - condH, { size: 13, bold: true, color: thenColor, valign: "top" });
  };
  card("Crisis", 292, 124, C.crisis, null, "Crisis", "FFFFFF",
    "Top label is Suicidal, or P(Suicidal) \u2265 0.35", C.crisisBody, 20,
    "Fixed hotlines: MIASA 1800-180-066\nand Befrienders KL 03-7627 2929", "FFFFFF");
  card("Heightened caution", 432, 128, C.ochreFill, C.ochreBorder, "Heightened caution", C.ochreInk,
    "Distress \u2265 3.25, a rating at its worst, or P(Suicidal) 0.15 to 0.35", C.ink, 38,
    "Gentler response, with support", C.ochreInk);
  card("Standard", 574, 104, C.sageFill, null, "Standard", C.sageDeep,
    "Everything else", C.ink, 20, "Warm response", C.sageDeep);

  // ===== Supabase =====
  file("Supabase logo", path.join(__dirname, "img/supabase.png"), 40, 574, 114, 22);
  box("Sign-in box", 40, 608, 210, 74, C.surface, { line: C.border, r: 12 });
  img("Sign-in icon", icon.lock, 56, 633, 24, 24);
  text("Sign-in title", "Sign-in", 92, 624, 150, 22, { size: 16, bold: true });
  text("Sign-in subtitle", "Email and password", 92, 646, 150, 18, { size: 12, color: C.muted });

  box("PostgreSQL box", 380, 608, 358, 74, C.surface, { line: C.border, r: 12 });
  img("PostgreSQL icon", icon.db, 396, 633, 24, 24);
  text("PostgreSQL title", "PostgreSQL", 432, 624, 200, 22, { size: 16, bold: true });
  text("PostgreSQL subtitle", "Row-level security per student", 432, 646, 230, 18, { size: 12, color: C.muted });

  // ===== Arrows and labels =====
  arrow("Arrow app to backend", 244, 162, 350, 162);
  arrow("Arrow backend to app", 350, 206, 244, 206);
  badge("Label 1 badge", 1, 254, 136, 18);
  text("Label 1", "Check-in", 278, 135, 70, 20, { size: 13, bold: true, color: C.forest });
  badge("Label 6 badge", 6, 254, 214, 18);
  text("Label 6", "Response", 278, 213, 70, 20, { size: 13, bold: true, color: C.forest });

  arrow("Arrow backend to OpenAI", 736, 108, 842, 108);
  arrow("Arrow OpenAI to backend", 842, 140, 736, 140);
  badge("Label 5 badge", 5, 746, 82, 18);
  badge("Label 7 badge (OpenAI)", 7, 768, 82, 18);
  text("Label prompt", "Prompt", 792, 81, 50, 20, { size: 13, bold: true, color: C.forest });
  text("Label text back", "Text back", 746, 146, 90, 20, { size: 13, bold: true, color: C.forest });

  arrow("Arrow choose the path", 736, 236, 842, 236, { color: C.sage, dash: "dash" });
  badge("Label 4 badge", 4, 768, 212, 18, C.sage);

  arrow("Arrow backend to classifier", 410, 342, 410, 402);
  arrow("Arrow classifier to backend", 440, 402, 440, 342);
  badge("Label 3 badge", 3, 452, 352, 18);
  text("Label 3", "Journal text", 476, 351, 110, 20, { size: 13, bold: true, color: C.forest });
  text("Label 3 note", "Probabilities back", 452, 372, 140, 18, { size: 12, color: C.muted });

  arrow("Arrow backend to PostgreSQL", 680, 342, 680, 606);
  arrow("Arrow PostgreSQL to backend", 708, 606, 708, 342);
  badge("Label 2 badge", 2, 622, 414, 18);
  badge("Label 7 badge (database)", 7, 644, 414, 18);
  text("Label database", "Save, read", 584, 436, 84, 20, { size: 13, bold: true, color: C.forest, align: "right" });

  arrow("Arrow app to sign-in", 186, 500, 186, 606);
  arrow("Arrow sign-in to app", 214, 606, 214, 500);
  text("Label sign-in", "Email, password", 226, 514, 120, 20, { size: 13, bold: true, color: C.forest });
  text("Label sign-in note", "Token back", 226, 533, 120, 18, { size: 12, color: C.muted });

  await pres.writeFile({ fileName: OUT });
  console.log("wrote", OUT);
})();
