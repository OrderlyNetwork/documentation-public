import fs from "node:fs/promises";
import path from "node:path";
import process from "node:process";
import { pathToFileURL } from "node:url";
import { parse } from "yaml";

const ROOT = process.cwd();
const SPECS = ["orderly.openapi", "sv.openapi"];

export async function generateOpenApiJson() {
  for (const specName of SPECS) {
    const yamlPath = path.join(ROOT, `${specName}.yaml`);
    const jsonPath = path.join(ROOT, `${specName}.json`);
    const raw = await fs.readFile(yamlPath, "utf8");
    const document = parse(raw) as unknown;

    if (!document || typeof document !== "object" || Array.isArray(document)) {
      throw new Error(`Expected ${specName}.yaml to parse as an OpenAPI object`);
    }

    const serialized = `${JSON.stringify(document, null, 2)}\n`;
    const roundTripped = JSON.parse(serialized) as unknown;
    if (JSON.stringify(roundTripped) !== JSON.stringify(document)) {
      throw new Error(`JSON serialization changed the content of ${specName}.yaml`);
    }

    await fs.writeFile(jsonPath, serialized, "utf8");
    console.log(`Generated ${specName}.json (${serialized.length} chars)`);
  }
}

const isCli =
  process.argv[1] !== undefined &&
  import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href;

if (isCli) {
  generateOpenApiJson().catch((error) => {
    console.error(error instanceof Error ? error.message : error);
    process.exitCode = 1;
  });
}
