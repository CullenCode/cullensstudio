import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import { createReadStream } from "node:fs";
import { gzipSync } from "node:zlib";
import { createInterface } from "node:readline";
import path from "node:path";
import { fileURLToPath } from "node:url";

const repositoryRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const privateDataDirectory = path.join(repositoryRoot, "Music Man", "data");
const publicPageDirectory = path.join(repositoryRoot, "public", "cullens-extended-history");
const publicDataDirectory = path.join(publicPageDirectory, "data");
const entriesPath = path.join(privateDataDirectory, "spotify-extended-history.jsonl");
const metadataPath = path.join(privateDataDirectory, "spotify-extended-history-meta.json");

async function buildPublicHistory() {
  const metadata = JSON.parse(await readFile(metadataPath, "utf8"));
  const entries = new Map();
  let recordCount = 0;

  const lines = createInterface({
    input: createReadStream(entriesPath, { encoding: "utf8" }),
    crlfDelay: Infinity,
  });

  for await (const line of lines) {
    if (!line) continue;
    const entry = JSON.parse(line);
    let yearEntries = entries.get(entry.year);
    if (!yearEntries) entries.set(entry.year, yearEntries = []);
    yearEntries.push([
      entry.playedAt,
      entry.year,
      entry.kind,
      entry.sourceSection,
      entry.title,
      entry.kind === "audiobook" ? null : entry.artist,
      entry.album,
      entry.uri,
      entry.durationMs,
      entry.skipped,
      entry.shuffle,
      entry.offline,
      entry.reasonStart,
      entry.reasonEnd,
    ]);
    recordCount += 1;
  }

  if (recordCount !== metadata.recordCount) {
    throw new Error("The public history build did not read every normalized record.");
  }

  await mkdir(publicDataDirectory, { recursive: true });

  let compressedBytes = 0;
  for (const [year, yearEntries] of entries) {
    const compressed = gzipSync(JSON.stringify(yearEntries), { level: 9 });
    await writeFile(path.join(publicDataDirectory, `${year}.json.gz`), compressed);
    compressedBytes += compressed.byteLength;
  }

  const publicMetadata = {
    recordCount,
    totalDurationMs: metadata.totalDurationMs,
    rangeStart: metadata.rangeStart,
    rangeEnd: metadata.rangeEnd,
    years: [...entries.keys()].sort((a, b) => a - b),
    countsByYear: metadata.countsByYear,
    countsByKind: metadata.countsByKind,
    countsBySection: metadata.countsBySection,
    fields: [
      "playedAt",
      "year",
      "kind",
      "sourceSection",
      "title",
      "artistOrShow",
      "albumOrCollection",
      "spotifyUri",
      "durationMs",
      "skipped",
      "shuffle",
      "offline",
      "reasonStart",
      "reasonEnd",
    ],
  };
  const metadataPathOut = path.join(publicPageDirectory, "data", "index.json");
  const metadataTempPath = `${metadataPathOut}.tmp`;
  await writeFile(metadataTempPath, JSON.stringify(publicMetadata, null, 2), "utf8");
  await rename(metadataTempPath, metadataPathOut);

  console.log(
    `Built public history assets for ${recordCount.toLocaleString()} records across ${entries.size} years (${(compressedBytes / 1_000_000).toFixed(2)} MB compressed).`,
  );
}

buildPublicHistory().catch((error) => {
  console.error(error instanceof Error ? error.message : "Could not build the public history page.");
  process.exitCode = 1;
});
