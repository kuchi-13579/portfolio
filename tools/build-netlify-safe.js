const fs = require("fs");
const path = require("path");

const root = process.cwd();
const outDir = path.join(root, "_netlify_upload_safe");
const mediaDir = path.join(outDir, "media", "works");

function ensureInsideRoot(target) {
  const resolved = path.resolve(target);
  if (!resolved.startsWith(root)) {
    throw new Error(`Refusing to write outside workspace: ${resolved}`);
  }
  return resolved;
}

function copyRecursive(source, destination) {
  const stat = fs.statSync(source);
  if (stat.isDirectory()) {
    fs.mkdirSync(destination, { recursive: true });
    for (const entry of fs.readdirSync(source)) {
      copyRecursive(path.join(source, entry), path.join(destination, entry));
    }
    return;
  }
  fs.mkdirSync(path.dirname(destination), { recursive: true });
  fs.copyFileSync(source, destination);
}

function walk(value, visit) {
  if (Array.isArray(value)) {
    for (const item of value) walk(item, visit);
    return;
  }
  if (value && typeof value === "object") {
    for (const [key, child] of Object.entries(value)) {
      if ((key === "path" || key === "cover") && typeof child === "string") {
        value[key] = visit(child);
      } else {
        walk(child, visit);
      }
    }
  }
}

ensureInsideRoot(outDir);
if (fs.existsSync(outDir)) fs.rmSync(outDir, { recursive: true, force: true });
fs.mkdirSync(mediaDir, { recursive: true });

const rootFiles = [
  "index.html",
  "brand.html",
  "brand-shuihu.html",
  "brand-zaoxiang.html",
  "brand-jianguo.html",
  "poster.html",
  "logo.html",
  "video.html",
  "styles.css",
  "works-render.js"
];

for (const file of rootFiles) {
  copyRecursive(path.join(root, file), path.join(outDir, file));
}
copyRecursive(path.join(root, "assets"), path.join(outDir, "assets"));

const dataSource = fs.readFileSync(path.join(root, "works-data.js"), "utf8");
const match = dataSource.match(/window\.WORKS_DATA\s*=\s*([\s\S]*);\s*$/);
if (!match) throw new Error("Could not parse works-data.js");

const data = JSON.parse(match[1]);
const copied = new Map();
let index = 1;

walk(data, (assetPath) => {
  const source = path.join(root, assetPath);
  if (!fs.existsSync(source)) return assetPath;
  if (copied.has(assetPath)) return copied.get(assetPath);

  const ext = path.extname(assetPath).toLowerCase() || ".bin";
  const safeName = `asset_${String(index).padStart(3, "0")}${ext}`;
  index += 1;

  const destination = path.join(mediaDir, safeName);
  fs.copyFileSync(source, destination);

  const safePath = `media/works/${safeName}`;
  copied.set(assetPath, safePath);
  return safePath;
});

fs.writeFileSync(
  path.join(outDir, "works-data.js"),
  `window.WORKS_DATA = ${JSON.stringify(data, null, 2)};\n`,
  "utf8"
);

fs.writeFileSync(
  path.join(outDir, "NETLIFY上传说明.txt"),
  [
    "Netlify 安全版上传说明",
    "",
    "这个文件夹已经把作品图片和视频整理为英文数字路径：media/works/asset_001.jpg。",
    "这样可以避免 Netlify 线上环境因为中文路径、空格、括号或特殊符号导致图片丢失。",
    "",
    "上传方式：",
    "1. 优先上传 netlify-portfolio-safe.zip。",
    "2. 或者把整个 _netlify_upload_safe 文件夹拖到 Netlify 的 Deploy manually 区域。",
    "3. 上传内容的根目录必须直接包含 index.html。",
    "",
    "不要上传旧的 _netlify_upload 或外层工作目录。"
  ].join("\n"),
  "utf8"
);

const totalFiles = copied.size;
console.log(`Created ${outDir}`);
console.log(`Copied ${totalFiles} referenced media files into media/works`);
