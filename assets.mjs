import sharp from "sharp";
import fs from "node:fs";
let dir = process.argv[2] + "/";
const signatures = [
  "SDJGgTA2ooRK1Igo1XbUKKXf2NnZP7xEKUk7OryEmS/mpesTwk",
  "NoAEyLZRAkIAGHBAA5yoFjk9LUMB3ovZ2VVevOdp9/zDP/C3B3",
  "yonjp//hj/761qc9/UEv+Wpbp689f/dSzV2EQEYSkBYCMG62hZ",
  "xC2v+8nd6RvGdZai1rRssbWlvX/4rQe9/KsOj3jjOy5tLMv2da",
  "sX2sn3cq4Wy1sEbz42e6+czTUiW02FleXEdZv8orveQjH/5pf/",
  "KcmALck2CADboBAAxgYwkEYSJkJgG0m2wbYlARiDbWM7pWIbbB",
  "sV37ma3mNk7TcrlMp7hMCAjJgJ2WJACwJRHYlpBkI8kCEOIyCZ",
  "tr04vLRC3t5ZZGN9OLSxdf1CDDXIKWsXO6e2z999cbmn0tX55m",
  "NGVm6et80R1c3JvP6qu82DU3n9m6+77zt917KbradeG0JZNGoA",
  "rpNAYtbXWkupxWlEy2yZ49TS6pRntnf2V8uz+/sRSmNDgDHGtL",
  "msZSy7g+Go72Z7OFohu7bmoT3bzfOja6ZlJrKEpbhTOLnHYItw",
  "ZABh2N7ZOlweTtMYcu00TpHGbrb7Etec3jk262fpBz/ozC23PF",
  "li/2Wq857u7/zk/++E/+5E9NcOL4dVnjxV7uxW5+yPX33nbXfR",
  "Tp/o95aHT77j/OhSZzP1dVzniROnXuM1Xu+W6x70kJtveNzf/c",
];
const photos = [];
for (let f of fs.readdirSync(dir).filter((f) => f.endsWith(".png"))) {
  let b = fs.readFileSync(dir + f),
    i = signatures.indexOf(b.toString("base64").slice(200000, 200050));
  if (i < 0) continue;
  let { width, height } = await sharp(b).metadata();
  let widths = [480, 800, 1200, width].filter(
    (w, j, a) => w <= width && a.indexOf(w) === j,
  );
  photos[i] = {
    width,
    height,
    widths,
    alt: [
      "Two South Asian site engineers in white hard hats and yellow safety vests leaning over wide unfolded plans together in sunlit unfinished concrete building",
      "Concrete building frame under construction with tower crane",
      "Completed modern contemporary villa in stone timber and glass",
      "Development plot with survey tripod and plan foreground",
      "Construction workers wearing PPE at concrete columns",
      "Interior refurbishment in progress plaster and tools",
      "Elegant warm modern living room oak and limestone",
      "Modern entrance facade cladding and steps",
      "Vertical architectural elevation fins blue sky portrait",
      "Overhead planning table drawings tools material samples",
      "Modern sculptural concrete pedestrian bridge",
      "Designers discussing material samples close hands",
      "Precise timber staircase stone detailing",
      "Clean architectural shadows on textured concrete and wood",
    ][i],
  };
  for (let w of widths)
    await sharp(b)
      .resize(w)
      .webp({ quality: 80 })
      .toFile("public/img/" + i + "-" + w + ".webp");
}
console.log(photos.map((p) => p.width));
fs.writeFileSync("photos.js", "export default " + JSON.stringify(photos));
await sharp({
  create: { width: 700, height: 400, channels: 3, background: "white" },
})
  .composite(
    await Promise.all(
      photos.map(async (_, i) => ({
        input: await sharp("public/img/" + i + "-480.webp")
          .resize(175, 100)
          .png()
          .toBuffer(),
        left: (i % 4) * 175,
        top: Math.floor(i / 4) * 100,
      })),
    ),
  )
  .png()
  .toFile(".local-sheet.png");
