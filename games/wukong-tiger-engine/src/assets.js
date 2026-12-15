// Contract asset loading with byte-level progress. Assets come over HTTP (bun server.js serves web/assets) or, when
// the host has none (the public Pages build ships no game files), from a folder the player picks on their own machine.
// Two quality tiers: 低画质 = assets/ (WebP textures sized by camera distance, ~84 MB); 高画质 swaps the glbs listed in
// HQ_KEYS for their assets-hq/ copies (extract/optimize --hq: the export's full texture resolution as KTX2 / UASTC,
// transcoded to BC7 / ASTC on the GPU). Everything else is shared.
import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { KTX2Loader } from "three/addons/loaders/KTX2Loader.js";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";
import { mapConcurrent, fetchBytesWithRetry as fetchBytesCore } from "3a/core";
import { parseCollisionBinary } from "3a/3d";
import { ASSET_LABELS, getLang, tr } from "./i18n.js";

export { mapConcurrent };

/** Contract files: key -> path under web/. Parsed by extension (.glb -> glTF, .json -> object, .webp -> ImageBitmap, else
 * bytes) into loadAll().files[key]. Skill modules add their bundles here (+ a LABELS entry) and read them from
 * game.assets.files. */
export const ASSETS = {
  arenaJson: "assets/arena/arena.json",
  arenaGlb: "assets/arena/arena.glb",
  collision: "assets/arena/collision.bin",
  tigerGlb: "assets/tiger/tiger.glb",
  tigerAnims: "assets/tiger/tiger.anims.json",
  stoneDecoyGlb: "assets/tiger/stone_decoy.glb",
  playerGlb: "assets/player/wukong.glb",
  playerAnims: "assets/player/wukong.anims.json",
  tigerData: "assets/data/tiger.json",
  playerData: "assets/data/player.json",
  vfx: "assets/vfx/vfx.json",
  spellsGlb: "assets/player/spells.glb",
  spellsAnims: "assets/player/spells.anims.json",
  spellsData: "assets/data/spells.json",
  audio: "assets/audio/audio.json",
  stancesGlb: "assets/player/stances.glb",
  stancesAnims: "assets/player/stances.anims.json",
  stancesData: "assets/data/stances.json",
  bianhuaGlb: "assets/player/bianhua.glb",
  bianhuaAnims: "assets/player/bianhua.anims.json",
  bianhuaData: "assets/data/bianhua.json",
  formGlb: "assets/transform/psd_long.glb",
  formAnims: "assets/transform/psd_long.anims.json",
  formHair: "assets/transform/psd_long.hair.bin",
  formTailMask: "assets/transform/T_LYS_DuLongShouLing_01_weiba_M.webp",
  sheGlb: "assets/spirit/gycy_she.glb",
  sheAnims: "assets/spirit/gycy_she.anims.json",
  snakeGlb: "assets/spirit/gycy_shebang.glb",
  snakeAnims: "assets/spirit/gycy_shebang.anims.json",
};

/** contract glbs with a 高画质 copy at assets-hq/<same path> (the glbs that carry textures) */
export const HQ_KEYS = new Set(["arenaGlb", "tigerGlb", "playerGlb", "formGlb", "sheGlb", "snakeGlb"]);
export const hqPath = (path) => path.replace(/^assets\//, "assets-hq/");

const LABELS = {
  arenaJson: "场景信息", arenaGlb: "卧虎寺", collision: "碰撞", tigerGlb: "虎先锋", tigerAnims: "虎先锋动作", stoneDecoyGlb: "石像分身",
  playerGlb: "天命人", playerAnims: "天命人动作", tigerData: "虎先锋数值", playerData: "天命人数值", vfx: "特效",
  spellsGlb: "法术动作", spellsAnims: "法术动作表", spellsData: "法术数值", audio: "音效",
  stancesGlb: "棍法动作", stancesAnims: "棍法动作表", stancesData: "棍法数值",
  bianhuaGlb: "变身动作", bianhuaAnims: "变身动作表", bianhuaData: "变身数值", formGlb: "小黄龙", formAnims: "小黄龙动作",
  formHair: "小黄龙毛发", formTailMask: "小黄龙材质",
  sheGlb: "广谋", sheAnims: "广谋动作", snakeGlb: "毒蛇", snakeAnims: "毒蛇动作",
};

/** "assets/<dir>/<file>" -> File once useLocalFolder() accepted a pick; null = fetch over HTTP */
let localFiles = null;

/** True when the page's own host serves web/assets (local bun server.js); false on the asset-free Pages build. */
export async function hasServerAssets() {
  try { return (await fetch(ASSETS.arenaJson, { cache: "no-store" })).ok; } catch { return false; }
}

/**
 * Load from the files of an <input webkitdirectory> pick: the assets folder itself or any folder above it (e.g. web/).
 * Returns the contract paths that are missing; the source switches only when none are.
 */
export function useLocalFolder(fileList) {
  const named = new Map(), loose = new Map();
  for (const f of fileList) {
    const parts = f.webkitRelativePath.split("/");
    const i = parts.indexOf("assets");
    if (i >= 0 && i < parts.length - 1) named.set(["assets", ...parts.slice(i + 1)].join("/"), f);
    else loose.set(["assets", ...parts.slice(1)].join("/"), f); // picked folder is the assets folder, renamed
  }
  const files = named.size ? named : loose;
  const missing = Object.values(ASSETS).filter((p) => !files.has(p));
  if (missing.length) return missing;
  localFiles = files;
  // vfx.js loads its textures by URL through three's loaders: point those URLs at the picked files
  const urls = new Map();
  THREE.DefaultLoadingManager.setURLModifier((url) => {
    const f = files.get(url);
    if (!f) return url;
    if (!urls.has(url)) urls.set(url, URL.createObjectURL(f));
    return urls.get(url);
  });
  return [];
}

/** Bytes of a non-contract file under web/ (e.g. audio packs listed in audio.json): the picked local folder after
 * useLocalFolder(), else HTTP. Throws when the file is missing. Never from the HTTP cache, like the contract files:
 * audio.json always arrives fresh, and a cached older sfx.bin (servers without Cache-Control are cached heuristically,
 * for days when the file had not changed in weeks) would not match its byte offsets, silencing every sound effect. */
export async function fetchAsset(path) {
  const file = localFiles?.get(path);
  if (file) return new Uint8Array(await new Response(file).arrayBuffer());
  return fetchBytesWithRetry(path, () => {});
}

/** Retries transient HTTP/2 stream resets or slow-network drops via 3a/core (preserving local-folder file overrides). */
export async function fetchBytesWithRetry(url, onProgress, retries = 3) {
  const file = localFiles?.get(url);
  if (file) {
    const b = new Uint8Array(await new Response(file).arrayBuffer());
    onProgress?.(b.length, b.length);
    return b;
  }
  return fetchBytesCore(url, onProgress, retries, 350, { cache: "no-store" });
}

/** Decodes raw or WKC1 meshopt-compressed collision.bin via 3a/3d. */
export function parseCollision(bytes) {
  return parseCollisionBinary(bytes, MeshoptDecoder);
}

/** Loads every contract asset. onProgress(fraction, text). quality "high" (needs `renderer` for the GPU's compressed
 * formats) loads the HQ_KEYS glbs from assets-hq/; a picked local folder always loads the low tier.
 * Returns { arena, collisionGeometry, tiger, player, data, vfx, files, quality }. */
export async function loadAll(onProgress, { quality = "low", renderer = null } = {}) {
  const high = quality === "high" && !localFiles;
  const keys = Object.keys(ASSETS);
  const url = (k) => (high && HQ_KEYS.has(k) ? hqPath(ASSETS[k]) : ASSETS[k]);
  const state = Object.fromEntries(keys.map((k) => [k, { got: 0, total: 0, done: false }]));
  const report = (cur) => {
    let got = 0, total = 0, done = 0;
    for (const k of keys) {
      const s = state[k];
      got += s.got; total += Math.max(s.total, s.got, 1);
      if (s.done) done++;
    }
    const labelMap = ASSET_LABELS[getLang()] || LABELS;
    onProgress(got / total, `${labelMap[cur] || LABELS[cur]}　${(got / 1048576).toFixed(1)} MB　(${done}/${keys.length})`);
  };
  // the transcoder ships with three (libs/basis); its URL comes from the import map, like every three module
  const ktx2 = high ? new KTX2Loader().setTranscoderPath(import.meta.resolve("three/addons/libs/basis/")).detectSupport(renderer) : null;
  const loader = createGltfLoader(ktx2);
  const fetchOne = async (k) => {
    const bytes = await fetchBytesWithRetry(url(k), (g, t) => {
      state[k].got = g;
      if (t > 0) state[k].total = t;
      report(k);
    });
    state[k].done = true; report(k);
    return bytes;
  };
  const asJson = (b) => JSON.parse(new TextDecoder().decode(b));
  const asGltf = (b, path) => loader.parseAsync(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength), path.replace(/[^/]+$/, ""));

  const [bytes] = await Promise.all([mapConcurrent(keys, localFiles ? keys.length : 6, fetchOne), MeshoptDecoder.ready]);
  onProgress(1, high ? tr("解析模型、转码贴图…", "Decoding models & transcoding KTX2…") : tr("解析模型…", "Decoding models…"));
  let parsed;
  try {
    parsed = await Promise.all(keys.map((k, i) => {
      const path = url(k);
      if (path.endsWith(".glb")) return asGltf(bytes[i], path);
      if (path.endsWith(".json")) return asJson(bytes[i]);
      if (path.endsWith(".webp")) return createImageBitmap(new Blob([bytes[i]], { type: "image/webp" }));
      return bytes[i];
    }));
  } finally {
    ktx2?.dispose(); // transcoder workers
  }
  const files = Object.fromEntries(keys.map((k, i) => [k, parsed[i]]));
  for (const k of keys) if (url(k).endsWith(".glb")) releaseAfterUpload(files[k]);
  return {
    files,
    quality: high ? "high" : "low",
    arena: { json: files.arenaJson, gltf: files.arenaGlb },
    collisionGeometry: parseCollision(files.collision),
    tiger: { gltf: files.tigerGlb, anims: files.tigerAnims },
    player: { gltf: files.playerGlb, anims: files.playerAnims },
    data: { tiger: files.tigerData, player: files.playerData },
    vfx: files.vfx,
  };
}

/** A parsed glTF keeps its whole binary chunk (gltf.parser) and every KTX2 texture its transcoded mip chain after the
 * GPU upload; the game reads neither (the high tier would hold ~1.2 GB of them). glb textures are uploaded once. */
function releaseAfterUpload(gltf) {
  delete gltf.parser;
  gltf.scene.traverse((o) => {
    if (!o.material) return;
    for (const m of [].concat(o.material)) for (const v of Object.values(m)) if (v?.isCompressedTexture && !v.onUpdate) v.onUpdate = dropMips;
  });
}

function dropMips(t) {
  t.mipmaps = t.mipmaps.map(({ width, height }) => ({ width, height, data: null }));
  t.onUpdate = null;
}

/** one GLTFLoader for every contract glb: raw B1Character/B1Arena exports, extract/optimize output
 * (EXT_meshopt_compression + KHR_mesh_quantization + EXT_texture_webp) and its --hq output (+ KHR_texture_basisu) */
function createGltfLoader(ktx2) {
  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  return ktx2 ? loader.setKTX2Loader(ktx2) : loader;
}
