import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

/**
 * 收集某个 `__next.*` 异常嵌套目录下的所有文件（相对路径段列表）
 */
function collectNestedFiles(baseDir, currentDir, relParts, out) {
  const entries = fs.readdirSync(currentDir, { withFileTypes: true });
  for (const entry of entries) {
    const full = path.join(currentDir, entry.name);
    if (entry.isDirectory()) {
      collectNestedFiles(baseDir, full, [...relParts, entry.name], out);
    } else if (entry.isFile()) {
      out.push({ fullPath: full, relParts: [...relParts, entry.name] });
    }
  }
}

/**
 * 修复 Next.js 16.4.x 在 Windows 下 `output: "export"` 的已知路径分隔符缺陷：
 * `collectSegmentPathsImpl` 使用 `path.relative` 产生反斜杠路径，导致
 * `convertSegmentPathToStaticExportFilename` 未能将子段转为点分平面文件名，
 * 错误写出 `out/<route>/__next.<seg>/.../__PAGE__.txt` 目录结构，从而使浏览器
 * RSC 预取 `/<route>/__next.<seg>....__PAGE__.txt` 全部 404。
 *
 * 本函数将 `out/` 内全部 `__next.*` 目录扁平化为客户端路由器预期的点分文件，
 * 并清理空的异常 `__next.*` 目录；在 macOS/Linux 上为安全幂等空操作。
 */
export function flattenBrokenStaticSegmentDirs(outDir) {
  if (!fs.existsSync(outDir)) {
    throw new Error(`Static export output directory not found: ${outDir}`);
  }

  let flattenedDirs = 0;
  let movedFiles = 0;

  function walk(dir) {
    const entries = fs.readdirSync(dir, { withFileTypes: true });
    for (const entry of entries) {
      if (!entry.isDirectory()) continue;
      const fullPath = path.join(dir, entry.name);

      // 跳过静态 JS/CSS 资源目录
      if (entry.name === "_next") continue;

      if (entry.name.startsWith("__next.")) {
        const nestedFiles = [];
        collectNestedFiles(fullPath, fullPath, [], nestedFiles);
        for (const item of nestedFiles) {
          const flatName = [entry.name, ...item.relParts].join(".");
          const destPath = path.join(dir, flatName);
          if (fs.existsSync(destPath)) {
            fs.rmSync(destPath, { force: true });
          }
          fs.renameSync(item.fullPath, destPath);
          movedFiles += 1;
        }
        fs.rmSync(fullPath, { recursive: true, force: true });
        flattenedDirs += 1;
        continue;
      }

      walk(fullPath);
    }
  }

  walk(outDir);
  return { flattenedDirs, movedFiles };
}

const isDirectRun =
  process.argv[1] &&
  import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href;

if (isDirectRun) {
  const scriptDir = path.dirname(fileURLToPath(import.meta.url));
  const defaultOutDir = path.resolve(scriptDir, "..", "out");
  const targetDir = process.argv[2]
    ? path.resolve(process.argv[2])
    : defaultOutDir;
  const { flattenedDirs, movedFiles } =
    flattenBrokenStaticSegmentDirs(targetDir);
  if (flattenedDirs > 0) {
    console.log(
      `[fix-export-segments] flattened ${flattenedDirs} Windows RSC segment dirs (${movedFiles} files) in ${targetDir}`,
    );
  }
}
