import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";

const patterns = [
  ["private key", /-----BEGIN (?:RSA |EC |OPENSSH |DSA )?PRIVATE KEY-----/g],
  ["cloud access key", /\b(?:AKIA|ASIA)[A-Z0-9]{16}\b/g],
  [
    "GitHub token",
    /\b(?:gh[pousr]_[A-Za-z0-9]{30,}|github_pat_[A-Za-z0-9_]{40,})\b/g,
  ],
  [
    "API token",
    /\b(?:sk-[A-Za-z0-9_-]{24,}|sk_live_[A-Za-z0-9]{16,}|AIza[A-Za-z0-9_-]{35}|xox[baprs]-[A-Za-z0-9-]{20,})\b/g,
  ],
  [
    "credential assignment",
    /(?:api[_-]?key|access[_-]?token|private[_-]?key|password)\s*[:=]\s*["']([^"'\s]{12,})/gi,
  ],
  ["private home path", /\/(?:Users|home)\/[^/\s]+\//g],
];
const files = execFileSync(
  "git",
  ["ls-files", "--cached", "--others", "--exclude-standard", "-z"],
  { encoding: "utf8" },
)
  .split("\0")
  .filter(Boolean);
let findings = 0;
for (const file of files) {
  let content;
  try {
    content = readFileSync(file).toString("utf8");
  } catch {
    continue;
  }
  for (const [label, pattern] of patterns) {
    pattern.lastIndex = 0;
    for (const match of content.matchAll(pattern)) {
      const line = content.slice(0, match.index).split("\n").length;
      console.error(`${file}:${line} ${label}`);
      findings++;
    }
  }
}
if (findings) process.exitCode = 1;
else
  console.log(
    `Checked ${files.length} repository files. No matching credential patterns or private paths.`,
  );
