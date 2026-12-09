import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import JSZip from "jszip";
import PptxGenJS from "pptxgenjs";

const projectRoot = process.cwd();
const outputPath = path.resolve(
  projectRoot,
  process.env.PPTX_OUTPUT || "Presentasi_Sidang_KKN_Final.pptx",
);
const totalSlides = 8;
const slideSize = { width: 13.333333, height: 7.5 };
const videoPaths = Array.from({ length: totalSlides }, (_, index) =>
  path.join(projectRoot, `slide-full-${index + 1}.mp4`),
);
const ffmpegPath = process.env.FFMPEG_PATH || "ffmpeg";

function extractCover(videoPath) {
  const { error, status, stderr, stdout } = spawnSync(
    ffmpegPath,
    [
      "-v",
      "error",
      "-i",
      videoPath,
      "-frames:v",
      "1",
      "-f",
      "image2pipe",
      "-vcodec",
      "png",
      "pipe:1",
    ],
    { maxBuffer: 20 * 1024 * 1024 },
  );

  if (error) {
    throw new Error(`Tidak dapat menjalankan FFmpeg (${ffmpegPath}): ${error.message}`);
  }
  if (status !== 0 || !stdout?.length) {
    throw new Error(
      `Gagal mengekstrak cover dari ${videoPath}: ${stderr?.toString("utf8") || "output kosong"}`,
    );
  }

  return `data:image/png;base64,${stdout.toString("base64")}`;
}

function addPlaybackTiming(slideXml, slideNumber) {
  // PptxGenJS does not expose playback timing; normalize IDs and add native OOXML.
  let shapeId = 0;
  const normalizedXml = slideXml.replace(/<p:cNvPr id="\d+"/g, () => {
    shapeId += 1;
    return `<p:cNvPr id="${shapeId}"`;
  });
  const mediaShape = normalizedXml.match(
    /<p:pic>\s*<p:nvPicPr>\s*<p:cNvPr id="(\d+)" name="Full Slide Video"/,
  );

  if (!mediaShape) {
    throw new Error(`Tidak menemukan video layar penuh pada slide ${slideNumber}.`);
  }
  if (!normalizedXml.includes("</p:clrMapOvr>")) {
    throw new Error(`Struktur XML slide ${slideNumber} tidak memiliki clrMapOvr.`);
  }

  const timingXml =
    `<p:timing><p:tnLst><p:par><p:cTn id="1" dur="indefinite" restart="never" nodeType="tmRoot">` +
    `<p:childTnLst><p:par><p:cTn id="2" fill="hold"><p:stCondLst><p:cond delay="0"/></p:stCondLst>` +
    `<p:childTnLst><p:video><p:cMediaNode vol="80000"><p:cTn id="3" repeatCount="indefinite" fill="hold">` +
    `<p:stCondLst><p:cond delay="0"/></p:stCondLst></p:cTn><p:tgtEl><p:spTgt spid="${mediaShape[1]}"/></p:tgtEl>` +
    `</p:cMediaNode></p:video></p:childTnLst></p:cTn></p:par></p:childTnLst></p:cTn></p:par></p:tnLst></p:timing>`;
  const transitionXml = '<p:transition spd="med" advClick="1"><p:fade/></p:transition>';

  return normalizedXml.replace("</p:clrMapOvr>", `</p:clrMapOvr>${transitionXml}${timingXml}`);
}

function verifyVideoPlayback(slideXml, slideNumber) {
  const pictureCount = (slideXml.match(/<p:pic>/g) ?? []).length;
  if (pictureCount !== 1 || !slideXml.includes('name="Full Slide Video"')) {
    throw new Error(`Slide ${slideNumber} harus berisi satu video layar penuh.`);
  }

  const mediaTiming = slideXml.match(/<p:video>[\s\S]*?<\/p:video>/)?.[0];
  if (
    !mediaTiming ||
    !mediaTiming.includes('repeatCount="indefinite"') ||
    !mediaTiming.includes('delay="0"') ||
    mediaTiming.includes('display="0"') ||
    !slideXml.includes("<p:timing>")
  ) {
    throw new Error(`Autoplay/loop video tidak terpasang pada slide ${slideNumber}.`);
  }
}

const missingVideos = videoPaths.filter(
  (videoPath) => !fs.existsSync(videoPath) || fs.statSync(videoPath).size === 0,
);
if (missingVideos.length > 0) {
  throw new Error(
    `Klip layar penuh belum lengkap. Jalankan "pnpm run record:bg" terlebih dahulu:\n${missingVideos.join("\n")}`,
  );
}

const pptx = new PptxGenJS();
pptx.layout = "LAYOUT_WIDE";
pptx.author = "Aryasatya Naryama";
pptx.subject = "Sidang Konversi KKN Tematik";
pptx.title = "Transformasi Digital Pengelolaan Sampah Rumah Tangga";

for (let index = 0; index < totalSlides; index += 1) {
  const slide = pptx.addSlide();

  slide.addMedia({
    type: "video",
    path: videoPaths[index],
    cover: extractCover(videoPaths[index]),
    x: 0,
    y: 0,
    w: slideSize.width,
    h: slideSize.height,
    objectName: "Full Slide Video",
  });

  slide.background = { color: "060B19" };
}

await pptx.writeFile({ fileName: outputPath });
const archive = await JSZip.loadAsync(fs.readFileSync(outputPath));

for (let index = 0; index < totalSlides; index += 1) {
  const slidePath = `ppt/slides/slide${index + 1}.xml`;
  const slideFile = archive.file(slidePath);

  if (!slideFile) {
    throw new Error(`PPTX tidak memiliki ${slidePath}.`);
  }

  const slideXml = addPlaybackTiming(await slideFile.async("string"), index + 1);
  verifyVideoPlayback(slideXml, index + 1);
  archive.file(slidePath, slideXml);
}

fs.writeFileSync(
  outputPath,
  await archive.generateAsync({ type: "nodebuffer", compression: "DEFLATE" }),
);
console.log(`PPTX tersimpan: ${outputPath}`);
