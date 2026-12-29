import fs from "node:fs";
import sharp from "sharp";
const dir = process.env.USERPROFILE + "/Downloads/";
fs.mkdirSync("public/img", { recursive: true });
for (let i = 1; i <= 4; i++) {
  let s = sharp(dir + "logo-0" + i + ".png"),
    m = await s.metadata();
  let buf = await s.trim({ threshold: 1 }).png().toBuffer();
  console.log(
    i,
    m.width,
    m.height,
    m.hasAlpha,
    m.density,
    (await sharp(buf).stats()).dominant,
    await sharp(buf)
      .webp({ lossless: true })
      .toFile("public/img/logo" + i + ".webp"),
  );
}
const raw = fs.readFileSync(
  process.argv[2] || "FR_Builders_and_Developers_Master_Codex_Prompt.txt",
  "utf8",
);
const pages = raw
  .split(/=== [A-Z ]+ PAGE ===/)
  .slice(1, 5)
  .map((x) =>
    x
      .split("=== GLOBAL")[0]
      .split(/^\d+\. .+$/m)
      .map((y) =>
        y
          .split(/\r?\n/)
          .filter((l) => l.trim() && !/Developer note|\[/.test(l))
          .map((l) => l.replace(/^(?:[^:]+: |- )/, "").replaceAll("’", "'")),
      ),
  );
console.log(pages.map((p) => p.map((x) => x.length)));
fs.writeFileSync("copy.js", "export default " + JSON.stringify(pages, null, 2));
const pdf = await import("pdfjs-dist/legacy/build/pdf.mjs");
const doc = await pdf.getDocument({
  data: new Uint8Array(fs.readFileSync(dir + "FR logo Final.pdf")),
}).promise;
for (let i = 1; i <= doc.numPages; i++)
  console.log(
    i,
    (await (await doc.getPage(i)).getTextContent()).items
      .map((x) => x.str)
      .join(" ")
      .slice(0, 120),
  );
