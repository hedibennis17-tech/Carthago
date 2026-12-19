import { cp, mkdir, readdir, rm } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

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
const adminProductionPage = join(output, "admin", "production.html");
await mkdir(dirname(adminProductionPage), { recursive: true });
await cp(join(output, "production.html"), adminProductionPage);
console.log(`Static site built to ${output}`);
