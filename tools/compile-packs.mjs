import { compilePack } from "@foundryvtt/foundryvtt-cli";
import fs from "node:fs";
import path from "node:path";
const repo = process.argv[2];
const list = JSON.parse(fs.readFileSync(path.join(repo, "packs-src", "_packs.json"), "utf8"));
fs.rmSync(path.join(repo, "packs"), { recursive: true, force: true });
for (const p of list) {
  await compilePack(path.join(repo, "packs-src", p.name), path.join(repo, "packs", p.name), { log: false, recursive: false });
  console.log("compiled", p.name);
}
