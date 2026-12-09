import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { performance } from "node:perf_hooks";
import { spawnSync } from "node:child_process";
import { chromium } from "playwright";

const projectRoot = process.cwd();
const tempDirectory = fs.mkdtempSync(path.join(os.tmpdir(), "kkn-bg-recording-"));
const clipDurationSeconds = 4;
const clipDurationMs = clipDurationSeconds * 1000;
const stabilizationDelayMs = 3000;
const resolution = { width: 1280, height: 720 };
const candidates = process.env.PPTX_URL
  ? [process.env.PPTX_URL]
  : ["http://localhost:5173", "http://localhost:8443"];

function findFfmpeg() {
  const candidates = [
    process.env.FFMPEG_PATH,
    process.env.PLAYWRIGHT_FFMPEG_EXECUTABLE_PATH,
    "ffmpeg",
  ].filter(Boolean);

  for (const candidate of candidates) {
    const result = spawnSync(candidate, ["-hide_banner", "-encoders"], {
      encoding: "utf8",
    });
    const output = `${result.stdout ?? ""}${result.stderr ?? ""}`;
    if (!result.error && result.status === 0 && /\blibx264\b/.test(output)) {
      return candidate;
    }
  }

  throw new Error(
    "FFmpeg dengan encoder libx264 tidak ditemukan. Pasang build FFmpeg lengkap atau atur FFMPEG_PATH; FFmpeg bawaan Playwright hanya mendukung WebM.",
  );
}

function findFfprobe(ffmpegPath) {
  if (process.env.PLAYWRIGHT_FFPROBE_EXECUTABLE_PATH) {
    return process.env.PLAYWRIGHT_FFPROBE_EXECUTABLE_PATH;
  }

  const systemFfprobe = spawnSync("ffprobe", ["-version"], { stdio: "ignore" });
  if (!systemFfprobe.error && systemFfprobe.status === 0) {
    return "ffprobe";
  }

  const bundledFfprobe = path.join(
    path.dirname(ffmpegPath),
    process.platform === "win32" ? "ffprobe.exe" : "ffprobe",
  );
  if (fs.existsSync(bundledFfprobe)) return bundledFfprobe;

  throw new Error("FFprobe tidak ditemukan untuk memvalidasi klip hasil rekaman.");
}

async function findRunningApp() {
  for (const baseUrl of candidates) {
    try {
      const response = await fetch(`${baseUrl}/?slide=1&export=ppt`, {
        signal: AbortSignal.timeout(5000),
      });
      if (response.ok) return baseUrl;
    } catch {
      // Try the next configured Vite port.
    }
  }

  throw new Error(
    `Server Vite tidak ditemukan. Jalankan "pnpm dev" lalu coba lagi. Port dicoba: ${candidates.join(", ")}`,
  );
}

async function waitForSlide(page, slideNumber) {
  await page.waitForFunction(
    (expected) =>
      document.querySelector(".deck-frame")?.getAttribute("data-slide-number") === expected,
    String(slideNumber),
    { timeout: 5000 },
  );
}

function runFfmpeg(ffmpegPath, inputPath, startSeconds, outputPath) {
  const result = spawnSync(
    ffmpegPath,
    [
      "-y",
      "-ss",
      startSeconds.toFixed(3),
      "-i",
      inputPath,
      "-t",
      String(clipDurationSeconds),
      "-an",
      "-vf",
      `scale=${resolution.width}:${resolution.height}:flags=lanczos,fps=30`,
      "-c:v",
      "libx264",
      "-profile:v",
      "baseline",
      "-level",
      "3.1",
      "-preset",
      "medium",
      "-crf",
      "18",
      "-pix_fmt",
      "yuv420p",
      "-movflags",
      "+faststart",
      outputPath,
    ],
    { stdio: "inherit" },
  );

  if (result.error) {
    throw new Error(`FFmpeg tidak dapat dijalankan: ${result.error.message}`);
  }
  if (result.status !== 0) {
    throw new Error(
      `Konversi klip ${path.basename(outputPath)} gagal dengan status ${result.status}.`,
    );
  }
  if (!fs.existsSync(outputPath) || fs.statSync(outputPath).size === 0) {
    throw new Error(`FFmpeg tidak menghasilkan klip yang valid: ${outputPath}`);
  }
}

function verifyClip(ffprobePath, outputPath) {
  const result = spawnSync(
    ffprobePath,
    [
      "-v",
      "error",
      "-select_streams",
      "v:0",
      "-show_entries",
      "stream=codec_name,profile,width,height,level,pix_fmt",
      "-show_entries",
      "format=duration",
      "-of",
      "json",
      outputPath,
    ],
    { encoding: "utf8" },
  );

  if (result.error) {
    throw new Error(`FFprobe tidak dapat dijalankan: ${result.error.message}`);
  }
  if (result.status !== 0) {
    throw new Error(`FFprobe gagal memvalidasi klip: ${outputPath}`);
  }

  const metadata = JSON.parse(result.stdout);
  const stream = metadata.streams?.[0];
  const duration = Number(metadata.format?.duration);
  if (
    stream?.width !== resolution.width ||
    stream?.height !== resolution.height ||
    stream?.codec_name !== "h264" ||
    !/baseline/i.test(stream?.profile ?? "") ||
    stream?.level !== 31 ||
    stream?.pix_fmt !== "yuv420p" ||
    !Number.isFinite(duration) ||
    Math.abs(duration - clipDurationSeconds) > 0.05
  ) {
    throw new Error(
      `Klip ${path.basename(outputPath)} harus H.264 Baseline Level 3.1, yuv420p, 1280x720, 4 detik; aktual ${stream?.codec_name} ${stream?.profile} L${stream?.level}, ${stream?.pix_fmt}, ${stream?.width}x${stream?.height}, ${duration}s.`,
    );
  }
}

const browser = await chromium.launch({ headless: true });
let context;

try {
  const appUrl = await findRunningApp();
  context = await browser.newContext({
    viewport: resolution,
    recordVideo: { dir: tempDirectory, size: resolution },
  });
  const ffmpegPath = findFfmpeg();
  const ffprobePath = findFfprobe(ffmpegPath);
  for (let slideNumber = 1; slideNumber <= 8; slideNumber += 1) {
    const page = await context.newPage();
    const recordingStartedAt = performance.now();
    const startingSlide = slideNumber === 1 ? 2 : slideNumber - 1;
    await page.goto(`${appUrl}/?slide=${startingSlide}&export=ppt`, {
      waitUntil: "domcontentloaded",
    });
    await waitForSlide(page, startingSlide);
    await page.waitForFunction(
      () => {
        const background = document.querySelector(".three-background");
        return (
          background?.dataset.earthReady === "true" || background?.dataset.earthError === "true"
        );
      },
      null,
      { timeout: 180_000 },
    );
    if ((await page.locator(".three-background").getAttribute("data-earth-ready")) !== "true") {
      throw new Error(`Earth model or its textures failed to load for slide ${slideNumber}.`);
    }

    await page.waitForTimeout(stabilizationDelayMs);
    const startSeconds = (performance.now() - recordingStartedAt) / 1000;
    await page.keyboard.press(slideNumber === 1 ? "ArrowLeft" : "ArrowRight");
    await waitForSlide(page, slideNumber);
    await page.waitForTimeout(clipDurationMs);

    const video = page.video();
    await page.close();
    const webmPath = await video?.path();
    if (!webmPath || !fs.existsSync(webmPath)) {
      throw new Error(`Playwright did not record slide ${slideNumber} to WebM.`);
    }

    const outputPath = path.join(projectRoot, `slide-full-${slideNumber}.mp4`);
    runFfmpeg(ffmpegPath, webmPath, startSeconds, outputPath);
    verifyClip(ffprobePath, outputPath);
    console.log(
      `Klip layar penuh slide ${slideNumber} tersimpan dengan transisi kamera: ${outputPath}`,
    );
  }
} finally {
  try {
    if (context) await context.close();
  } finally {
    try {
      await browser.close();
    } finally {
      fs.rmSync(tempDirectory, {
        recursive: true,
        force: true,
        maxRetries: 5,
        retryDelay: 200,
      });
    }
  }
}
