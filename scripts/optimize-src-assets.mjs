#!/usr/bin/env node
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import sharp from 'sharp';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');
const ASSETS_DIR = path.resolve(ROOT_DIR, 'src/assets');

const RASTER_INPUT_EXTS = new Set(['.jpg', '.jpeg', '.png', '.bmp', '.tif', '.tiff']);
const CODE_EXTENSIONS = new Set([
  '.ts',
  '.tsx',
  '.js',
  '.jsx',
  '.mjs',
  '.cjs',
  '.css',
  '.scss',
  '.html',
  '.json',
  '.md',
]);

const CODE_SCAN_TARGETS = [
  path.resolve(ROOT_DIR, 'src'),
  path.resolve(ROOT_DIR, 'server'),
  path.resolve(ROOT_DIR, 'server.ts'),
  path.resolve(ROOT_DIR, 'index.html'),
  path.resolve(ROOT_DIR, 'vite.config.ts'),
];

function parseArgs(argv) {
  const opts = {
    maxWidth: 1200,
    maxHeight: 1200,
    quality: 82,
    dryRun: false,
    keepOriginals: false,
    force: false,
  };

  for (const arg of argv) {
    if (arg === '--dry-run') opts.dryRun = true;
    else if (arg === '--keep-originals') opts.keepOriginals = true;
    else if (arg === '--force') opts.force = true;
    else if (arg.startsWith('--max-width=')) {
      const n = Number(arg.split('=')[1]);
      if (Number.isFinite(n) && n > 0) opts.maxWidth = Math.round(n);
    } else if (arg.startsWith('--max-height=')) {
      const n = Number(arg.split('=')[1]);
      if (Number.isFinite(n) && n > 0) opts.maxHeight = Math.round(n);
    } else if (arg.startsWith('--quality=')) {
      const n = Number(arg.split('=')[1]);
      if (Number.isFinite(n) && n >= 1 && n <= 100) opts.quality = Math.round(n);
    }
  }

  return opts;
}

function walkDir(dir, predicate, results = []) {
  if (!fs.existsSync(dir)) return results;
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  for (const entry of entries) {
    if (entry.name === 'node_modules' || entry.name === 'dist' || entry.name.startsWith('.')) {
      continue;
    }
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      walkDir(fullPath, predicate, results);
    } else if (entry.isFile() && predicate(fullPath)) {
      results.push(fullPath);
    }
  }
  return results;
}

function formatBytes(bytes) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function escapeRegExp(str) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function collectCodeFiles() {
  const files = [];
  for (const target of CODE_SCAN_TARGETS) {
    if (!fs.existsSync(target)) continue;
    const stat = fs.statSync(target);
    if (stat.isFile()) {
      files.push(target);
    } else if (stat.isDirectory()) {
      walkDir(
        target,
        (filePath) => CODE_EXTENSIONS.has(path.extname(filePath).toLowerCase()),
        files
      );
    }
  }
  return files;
}

async function optimizeImage(filePath, opts) {
  const ext = path.extname(filePath).toLowerCase();
  const isAlreadyWebp = ext === '.webp';
  const targetPath = isAlreadyWebp
    ? filePath
    : filePath.slice(0, filePath.length - ext.length) + '.webp';

  const originalBytes = fs.statSync(filePath).size;
  const image = sharp(filePath, { failOn: 'none' }).rotate();
  const metadata = await image.metadata();
  const origWidth = metadata.width || 0;
  const origHeight = metadata.height || 0;

  const needsResize = origWidth > opts.maxWidth || origHeight > opts.maxHeight;

  if (isAlreadyWebp && !needsResize && !opts.force) {
    return { skipped: true, filePath, targetPath };
  }

  let pipeline = sharp(filePath, { failOn: 'none' }).rotate();
  if (needsResize) {
    pipeline = pipeline.resize({
      width: opts.maxWidth,
      height: opts.maxHeight,
      fit: 'inside',
      withoutEnlargement: true,
    });
  }

  const outputBuffer = await pipeline
    .webp({
      quality: opts.quality,
      effort: 5,
      smartSubsample: true,
    })
    .toBuffer();

  const outMeta = await sharp(outputBuffer).metadata();
  const newBytes = outputBuffer.length;

  // Se já era WebP e o arquivo reprocessado ficou maior sem redução de dimensão, preserva o original
  if (isAlreadyWebp && !needsResize && newBytes >= originalBytes) {
    return { skipped: true, filePath, targetPath };
  }

  if (!opts.dryRun) {
    if (isAlreadyWebp) {
      const tmpPath = `${targetPath}.tmp-${process.pid}`;
      fs.writeFileSync(tmpPath, outputBuffer);
      fs.renameSync(tmpPath, targetPath);
    } else {
      fs.writeFileSync(targetPath, outputBuffer);
      if (!opts.keepOriginals && fs.existsSync(filePath)) {
        fs.unlinkSync(filePath);
      }
    }
  }

  return {
    skipped: false,
    filePath,
    targetPath,
    changedExt: !isAlreadyWebp,
    origWidth,
    origHeight,
    newWidth: outMeta.width || origWidth,
    newHeight: outMeta.height || origHeight,
    originalBytes,
    newBytes,
  };
}

function updateCodeReferences(conversions, dryRun) {
  const pathPairs = conversions
    .filter((item) => item.changedExt)
    .map((item) => {
      const oldRel = path.relative(path.resolve(ROOT_DIR, 'src'), item.filePath).replace(/\\/g, '/');
      const newRel = path.relative(path.resolve(ROOT_DIR, 'src'), item.targetPath).replace(/\\/g, '/');
      return { oldRel, newRel };
    });

  if (pathPairs.length === 0) {
    return [];
  }

  const codeFiles = collectCodeFiles();
  const updatedFiles = [];

  for (const codeFile of codeFiles) {
    const content = fs.readFileSync(codeFile, 'utf-8');
    let nextContent = content;

    for (const { oldRel, newRel } of pathPairs) {
      // Atualiza caminhos relativos (../assets/...), aliases (@/src/assets/...) ou URLs (/src/assets/...)
      const regex = new RegExp(escapeRegExp(oldRel), 'g');
      if (regex.test(nextContent)) {
        nextContent = nextContent.replace(regex, newRel);
      }
    }

    if (nextContent !== content) {
      if (!dryRun) {
        fs.writeFileSync(codeFile, nextContent, 'utf-8');
      }
      updatedFiles.push(path.relative(ROOT_DIR, codeFile).replace(/\\/g, '/'));
    }
  }

  return updatedFiles;
}

async function main() {
  const opts = parseArgs(process.argv.slice(2));

  if (!fs.existsSync(ASSETS_DIR)) {
    console.log('[optimize-assets] Diretório src/assets não encontrado. Nada a processar.');
    return;
  }

  const imageFiles = walkDir(ASSETS_DIR, (filePath) => {
    const ext = path.extname(filePath).toLowerCase();
    return RASTER_INPUT_EXTS.has(ext) || ext === '.webp';
  });

  if (imageFiles.length === 0) {
    console.log('[optimize-assets] Nenhuma imagem encontrada em src/assets.');
    return;
  }

  const results = [];
  for (const filePath of imageFiles) {
    const res = await optimizeImage(filePath, opts);
    results.push(res);
  }

  const processed = results.filter((r) => !r.skipped);
  if (processed.length === 0) {
    console.log(
      `[optimize-assets] Todas as ${imageFiles.length} imagens em src/assets já estão otimizadas em WebP.`
    );
    return;
  }

  let totalBefore = 0;
  let totalAfter = 0;

  for (const item of processed) {
    totalBefore += item.originalBytes;
    totalAfter += item.newBytes;
    const savedPct =
      item.originalBytes > 0
        ? (((item.originalBytes - item.newBytes) / item.originalBytes) * 100).toFixed(1)
        : '0.0';
    const relSrc = path.relative(ROOT_DIR, item.filePath).replace(/\\/g, '/');
    const relDst = path.relative(ROOT_DIR, item.targetPath).replace(/\\/g, '/');
    console.log(
      `[optimize-assets] ${relSrc} (${item.origWidth}x${item.origHeight}, ${formatBytes(
        item.originalBytes
      )}) -> ${relDst} (${item.newWidth}x${item.newHeight}, ${formatBytes(
        item.newBytes
      )}, -${savedPct}%)`
    );
  }

  const updatedFiles = updateCodeReferences(processed, opts.dryRun);
  if (updatedFiles.length > 0) {
    console.log(
      `[optimize-assets] Referências atualizadas (${updatedFiles.length}): ${updatedFiles.join(', ')}`
    );
  }

  const totalSaved = totalBefore - totalAfter;
  const totalPct =
    totalBefore > 0 ? ((totalSaved / totalBefore) * 100).toFixed(1) : '0.0';
  const modeTag = opts.dryRun ? ' (dry-run)' : '';
  console.log(
    `[optimize-assets] Concluído${modeTag}: ${processed.length} imagem(ns) otimizada(s), ${formatBytes(
      totalBefore
    )} -> ${formatBytes(totalAfter)} (economia de ${formatBytes(totalSaved)} / ${totalPct}%).`
  );
}

main().catch((err) => {
  console.error('[optimize-assets] Erro ao otimizar imagens:', err);
  process.exit(1);
});
