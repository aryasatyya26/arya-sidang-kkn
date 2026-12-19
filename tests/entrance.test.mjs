import assert from "node:assert/strict";
import { test } from "node:test";
import { chromium } from "playwright";

const baseUrl = process.env.APP_BASE_URL ?? "http://127.0.0.1:8443";

function readGlbJson(buffer) {
  assert.equal(buffer.toString("ascii", 0, 4), "glTF");
  let offset = 12;

  while (offset < buffer.length) {
    const chunkLength = buffer.readUInt32LE(offset);
    const chunkType = buffer.toString("ascii", offset + 4, offset + 8);
    const chunkStart = offset + 8;
    if (chunkType === "JSON") {
      return JSON.parse(buffer.toString("utf8", chunkStart, chunkStart + chunkLength));
    }
    offset = chunkStart + chunkLength;
  }

  throw new Error("The planet GLB has no JSON chunk.");
}

function readJpegDimensions(buffer) {
  let offset = 2;
  while (offset < buffer.length) {
    if (buffer[offset] !== 0xff) {
      offset += 1;
      continue;
    }
    while (buffer[offset] === 0xff) offset += 1;
    const marker = buffer[offset];
    offset += 1;
    if (marker === 0xd8 || marker === 0xd9 || (marker >= 0xd0 && marker <= 0xd7)) continue;

    const segmentLength = buffer.readUInt16BE(offset);
    if (
      [0xc0, 0xc1, 0xc2, 0xc3, 0xc5, 0xc6, 0xc7, 0xc9, 0xca, 0xcb, 0xcd, 0xce, 0xcf].includes(
        marker,
      )
    ) {
      return {
        width: buffer.readUInt16BE(offset + 5),
        height: buffer.readUInt16BE(offset + 3),
      };
    }
    offset += segmentLength;
  }

  throw new Error("The original Sun texture is not a readable JPEG.");
}

test("Entrance keeps the original Sun texture and focuses the selected Earth", async (t) => {
  const browser = await chromium.launch({ headless: true });
  t.after(() => browser.close());

  const page = await browser.newPage();
  const pageErrors = [];
  const consoleErrors = [];
  const assetRequests = [];
  const assetResponses = [];
  const failedAssetRequests = [];
  page.on("pageerror", (error) => pageErrors.push(error.message));
  page.on("console", (message) => {
    if (message.type() === "error") consoleErrors.push(message.text());
  });
  page.on("requestfailed", (request) => {
    if (/\/models\//.test(request.url())) failedAssetRequests.push(request.url());
  });
  page.on("request", (request) => {
    if (/\/models\/(planet\.glb|scene-models\.glb)/.test(request.url())) {
      assetRequests.push(request.url());
    }
  });
  page.on("response", (response) => {
    if (/\/models\/(planet\.glb|sun-albedo\.jpg|scene-models\.glb)/.test(response.url())) {
      assetResponses.push({ url: response.url(), status: response.status() });
    }
  });
  const earthModelResponse = page.waitForResponse(
    (response) => response.url().includes("scene-models.glb?v=2") && response.status() === 200,
  );

  const planetAsset = await page.request.get(`${baseUrl}/models/planet.glb?v=4`);
  assert.equal(planetAsset.status(), 200, "planet.glb should be served successfully");
  const planetModel = readGlbJson(await planetAsset.body());
  assert.equal(planetModel.images[0].uri, "sun-albedo.jpg?v=1");
  const sunMaterial = planetModel.materials.find((material) => material.name === "MAT_TRAPPIST_1");
  assert.equal(sunMaterial?.emissiveTexture?.index, 0);

  const sunAsset = await page.request.get(`${baseUrl}/models/sun-albedo.jpg?v=1`);
  assert.equal(sunAsset.status(), 200, "the original Sun texture should be served successfully");
  const { width, height } = readJpegDimensions(await sunAsset.body());
  assert.ok(width >= 2048 && height >= 1024, `unexpected Sun texture size: ${width}x${height}`);

  await page.route("**/models/planet.glb*", async (route) => {
    await new Promise((resolve) => setTimeout(resolve, 2500));
    await route.continue();
  });
  await page.goto(baseUrl, { waitUntil: "domcontentloaded" });

  const entrance = page.getByRole("region", { name: "Entrance ke presentasi" });
  await entrance.waitFor({ state: "visible" });
  await page.getByRole("button", { name: "Fokuskan kamera ke planet ketiga" }).waitFor({
    state: "visible",
  });
  await page.getByText(/LOADING PLANET/).waitFor({ state: "visible" });

  await page.getByText("SYSTEM ONLINE", { exact: true }).waitFor({ state: "visible" });
  const modelResponse = assetResponses.find(
    ({ url, status }) => url.includes("planet.glb") && status === 200,
  );
  const textureResponse = assetResponses.find(
    ({ url, status }) => url.includes("sun-albedo.jpg") && status === 200,
  );
  const planetModelRequestIndex = assetRequests.findIndex((url) => url.includes("planet.glb"));
  const earthModelRequestIndex = assetRequests.findIndex((url) => url.includes("scene-models.glb"));
  assert.ok(modelResponse, "planet.glb should load in the entrance");
  assert.ok(textureResponse, "the Sun texture should load in the entrance");
  assert.ok(
    planetModelRequestIndex < earthModelRequestIndex,
    "the entrance planet model should load before the Earth handoff model",
  );

  await page.getByRole("button", { name: "Fokuskan kamera ke planet ketiga" }).click();
  await page.getByRole("region", { name: "Earth in focus" }).waitFor({ state: "visible" });
  await page.getByRole("button", { name: "Save The Earth" }).waitFor({ state: "visible" });
  await earthModelResponse;
  assert.deepEqual(failedAssetRequests, [], "model and texture requests should not fail");
  assert.deepEqual(pageErrors, [], "the entrance flow should not raise browser errors");
  assert.deepEqual(consoleErrors, [], "the entrance flow should not log browser errors");
});
