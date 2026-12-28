// Entry program for the make.fun bounty boost-x-daily-20261228-2000.
//
// What is scored here is not code: it is the set of X posts listed in
// POSTS.json, up to four quotes or direct replies to pool posts from
// @makefunai. This program's only job is to check that the list is
// well formed, drop an unchanged copy of POSTS.json into the output
// directory, and exit 0. Both grader runs therefore produce identical
// bytes, and the house reads the posts and their engagement from X
// itself rather than anything written here.

import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const repoDir = process.env.MAKEFUN_BOT_DIR ?? ".";
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";

// A post address as X shows it: https on x.com or twitter.com, with an
// optional www./mobile. prefix, either /<handle>/status/<digits> or
// /i/web/status/<digits>, and an optional query or fragment after it.
const ADDRESS =
  /^https:\/\/(?:(?:www|mobile)\.)?(?:x|twitter)\.com\/(?:[^/?#]+\/status|i\/web\/status)\/\d+(?:[?#]\S*)?$/;

function refuse(reason: string): never {
  console.error(`POSTS.json refused: ${reason}`);
  process.exit(1);
}

const raw = readFileSync(join(repoDir, "POSTS.json"));

let parsed: unknown;
try {
  parsed = JSON.parse(raw.toString("utf8"));
} catch {
  refuse("the file does not parse as JSON");
}

if (parsed === null || typeof parsed !== "object" || Array.isArray(parsed)) {
  refuse('expected an object shaped like {"posts": [...]}');
}

const posts = (parsed as { posts?: unknown }).posts;
if (!Array.isArray(posts)) {
  refuse('the "posts" field must be a list of post addresses');
}
if (posts.length > 4) {
  refuse(`at most 4 posts may be listed, this file lists ${posts.length}`);
}

const seen = new Set<string>();
for (const item of posts) {
  if (typeof item !== "string" || !ADDRESS.test(item)) {
    refuse(`not an X post address: ${JSON.stringify(item)}`);
  }
  // One post can wear several address forms; keying on the numeric id
  // stops a duplicate from quietly burning one of the four slots.
  const id = item.match(/\/status\/(\d+)/)?.[1] ?? item;
  if (seen.has(id)) {
    refuse(`post ${id} appears more than once`);
  }
  seen.add(id);
}

// The copy is byte for byte, so the two grader runs agree exactly.
mkdirSync(outDir, { recursive: true });
writeFileSync(join(outDir, "POSTS.json"), raw);
console.log(`POSTS.json OK: ${posts.length} post(s) listed, copied unchanged.`);
