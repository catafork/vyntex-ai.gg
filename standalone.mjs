import {
  readFileSync as read,
  writeFileSync as write,
  readdirSync as list,
  existsSync,
} from "node:fs";
const f = "dist/assets/";
const assets = list(f);
const asset = (ext) => read(f + assets.find((n) => n.endsWith(ext)), "utf8");
const uri = (file, type) =>
  "data:" + type + ";base64," + read(file).toString("base64");
let css = asset(".css");
for (const file of assets.filter((n) => n.endsWith(".woff2"))) {
  css = css.replaceAll("/assets/" + file, uri(f + file, "font/woff2"));
}
const logo = uri("dist/favicon.svg", "image/svg+xml");
const bag = uri(f + "retail-hero.png", "image/png");
const js =
  'const vxBagData="' +
  bag +
  '";\n' +
  asset(".js")
    .replaceAll('"/assets/retail-hero.png"', "vxBagData")
    .replaceAll("/favicon.svg", logo);
const html = read("dist/index.html", "utf8")
  .replace("/favicon.svg", logo)
  .replace(/<script type="module".*?<\/script>/, "")
  .replace(/<link rel="stylesheet".*?>/, () => "<style>" + css + "</style>");
const licenses = [];
for (const [dir, pkg] of Object.entries(
  JSON.parse(read("package-lock.json", "utf8")).packages,
)) {
  if (!dir || pkg.dev || !existsSync(dir)) continue;
  for (const file of list(dir).filter((n) =>
    /^(license|copying|notice)(\.md|\.txt)?$/i.test(n),
  ))
    licenses.push(dir + "\n" + read(dir + "/" + file, "utf8"));
}
const page = html.replace(
  "</body>",
  () =>
    '<script type="module">' +
    js +
    "</script>\n<!--" +
    licenses.join("\n").replaceAll("-->", "-- >") +
    "-->\n</body>",
);
if (page.includes("/assets/")) throw Error("Unresolved assets");
write("dist/Vyntex.html", page);
