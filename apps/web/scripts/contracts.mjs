import { writeFile, mkdir, readdir } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import openapiTS, { astToString } from "openapi-typescript";
import { compileFromFile } from "json-schema-to-typescript";

const schemas = new URL("../../../schemas/", import.meta.url);
const output = new URL("../src/contracts/", import.meta.url);
await mkdir(output, { recursive: true });
const api = await openapiTS(new URL("openapi.json", schemas));
await writeFile(new URL("api.ts", output), astToString(api));
for (const file of (await readdir(schemas)).filter((name) => name.endsWith(".schema.json"))) {
  const body = await compileFromFile(fileURLToPath(new URL(file, schemas)), { bannerComment: "", maxItems: 4 });
  await writeFile(new URL(file.replace(".schema.json", ".ts"), output), body);
}
