import { cp, mkdir, readdir, rm } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { build as bundle } from "esbuild";

const root = dirname(fileURLToPath(import.meta.url));
const output = join(root, "dist");

await rm(output, { recursive: true, force: true });
await mkdir(output, { recursive: true });

for (const file of ["index.html", "histoire.html"]) {
  await cp(join(root, file), join(output, file));
}

for (const directory of ["src", "assets"]) {
  await cp(join(root, directory), join(output, directory), { recursive: true });
}

async function copyPublicContents(source, destination) {
  await mkdir(destination, { recursive: true });
  for (const entry of await readdir(source, { withFileTypes: true })) {
    const from = join(source, entry.name);
    const to = join(destination, entry.name);
    if (entry.isDirectory()) {
      await cp(from, to, { recursive: true });
    } else {
      await cp(from, to);
    }
  }
}

await copyPublicContents(join(root, "public"), output);
await bundle({
  entryPoints: [join(root, "src/production.js")],
  outfile: join(output, "src/production.bundle.js"),
  bundle: true,
  format: "esm",
  platform: "browser",
  target: ["es2020"],
  minify: true,
});
console.log(`Static site built to ${output}`);
