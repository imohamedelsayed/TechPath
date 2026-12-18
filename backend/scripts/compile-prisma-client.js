const fs = require("node:fs");
const path = require("node:path");
const esbuild = require("esbuild");

const generatedRoot = path.resolve(__dirname, "../src/generated/prisma");

function collectFiles(dir, extension) {
  if (!fs.existsSync(dir)) {
    return [];
  }

  const results = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...collectFiles(fullPath, extension));
    } else if (entry.isFile() && entry.name.endsWith(extension)) {
      results.push(fullPath);
    }
  }
  return results;
}

function cleanGeneratedDir() {
  fs.rmSync(generatedRoot, { recursive: true, force: true });
}

function compilePrismaClient() {
  const ctsFiles = collectFiles(generatedRoot, ".cts");

  if (ctsFiles.length === 0) {
    throw new Error(`No generated .cts files found in ${generatedRoot}`);
  }

  for (const sourcePath of ctsFiles) {
    const sourceCode = fs.readFileSync(sourcePath, "utf8");
    const transformed = esbuild.transformSync(sourceCode, {
      loader: "ts",
      format: "cjs",
      platform: "node",
      target: "node24",
      supported: {
        "dynamic-import": false,
      },
      sourcefile: sourcePath,
    });

    const outputPath = sourcePath.slice(0, -4) + ".cjs";
    fs.writeFileSync(outputPath, transformed.code, "utf8");
    fs.unlinkSync(sourcePath);
  }

  console.info(
    JSON.stringify({
      event: "prisma_client_compiled_cjs",
      filesCompiled: ctsFiles.length,
      outputDir: generatedRoot,
    }),
  );
}

if (process.argv.includes("--clean")) {
  cleanGeneratedDir();
} else {
  compilePrismaClient();
}
