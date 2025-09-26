import fs from "fs";
import path from "path";
import readline from "readline";
import { fileURLToPath } from "url";

function parseArgs() {
  const args = new Map<string, string | boolean>();
  for (let i = 2; i < process.argv.length; i++) {
    const a = process.argv[i];
    if (a.startsWith("--")) {
      const [k, v] = a.slice(2).split("=");
      args.set(k, v ?? true);
    }
  }
  return args;
}

async function prompt(
  question: string,
  {
    mask = false,
    defaultValue,
  }: { mask?: boolean; defaultValue?: string } = {},
) {
  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
  });
  return await new Promise<string>((resolve) => {
    const ask = () =>
      rl.question(
        question + (defaultValue ? ` (${defaultValue})` : "") + ": ",
        (answer) => {
          rl.close();
          resolve(answer || defaultValue || "");
        },
      );

    if (!mask) return ask();

    // Masked input
    (rl as any)._writeToOutput = function (_: string) {
      if ((rl as any).stdoutMuted)
        rl.output.write("*\x1B[2K\x1B[200D" + question + ": " + "*".repeat(1));
    };
    (rl as any).stdoutMuted = true;
    ask();
  });
}

function ensureGitignore(root: string) {
  const gi = path.join(root, ".gitignore");
  const lines = [".env", "dist", "node_modules", ".DS_Store"];
  try {
    if (!fs.existsSync(gi)) {
      fs.writeFileSync(gi, lines.join("\n") + "\n");
      return;
    }
    const cur = fs.readFileSync(gi, "utf8");
    const next = new Set(cur.split(/\r?\n/).filter(Boolean));
    for (const l of lines) next.add(l);
    fs.writeFileSync(gi, Array.from(next).join("\n") + "\n");
  } catch {}
}

async function main() {
  const args = parseArgs();
  const __filename = fileURLToPath(import.meta.url);
  const __dirname = path.dirname(__filename);
  const root = path.resolve(__dirname, "..");
  const envPath = path.join(root, ".env");

  const yes = Boolean(args.get("yes") || args.get("y"));
  const force = Boolean(args.get("force") || args.get("f"));

  const existing = fs.existsSync(envPath)
    ? fs.readFileSync(envPath, "utf8")
    : "";
  if (existing && !force && !yes) {
    console.log(".env already exists. Use --force or --yes to overwrite.");
    return;
  }

  let googleKey = (
    process.env.GOOGLE_API_KEY ||
    String(args.get("GOOGLE_API_KEY") || args.get("google") || "")
  ).trim();
  if (!googleKey) {
    console.log(
      "Enter your Google Generative AI key (stored locally in .env, NOT committed):",
    );
    googleKey = (await prompt("GOOGLE_API_KEY", { mask: true })).trim();
  }

  const libre = (
    process.env.LIBRETRANSLATE_URL ||
    String(args.get("LIBRETRANSLATE_URL") || "https://libretranslate.de")
  ).trim();
  const ping = (
    process.env.PING_MESSAGE || String(args.get("PING_MESSAGE") || "ping")
  ).trim();

  const content = [
    `GOOGLE_API_KEY=${googleKey}`,
    `LIBRETRANSLATE_URL=${libre}`,
    `PING_MESSAGE=${ping}`,
    "",
  ].join("\n");

  fs.writeFileSync(envPath, content, { encoding: "utf8" });
  ensureGitignore(root);
  console.log(
    "✅ Wrote .env (secrets ignored by git). You can now run: pnpm dev",
  );
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
