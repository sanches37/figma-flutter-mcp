import { build } from 'esbuild';
import { writeFileSync, mkdirSync, readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const pluginRoot = resolve(__dirname, '..');
const distDir = resolve(pluginRoot, 'dist');

mkdirSync(distDir, { recursive: true });

await build({
  entryPoints: [resolve(pluginRoot, 'src/code.ts')],
  bundle: true,
  outfile: resolve(distDir, 'code.js'),
  target: 'es2017',
  format: 'iife',
  platform: 'browser',
  logLevel: 'info',
});

const uiResult = await build({
  entryPoints: [resolve(pluginRoot, 'src/ui.ts')],
  bundle: true,
  write: false,
  target: 'es2017',
  format: 'iife',
  platform: 'browser',
  logLevel: 'info',
});

const uiJs = uiResult.outputFiles[0].text;

const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <title>Variable Bridge</title>
  <style>
    body { font-family: -apple-system, sans-serif; font-size: 12px; padding: 12px; margin: 0; }
    h3 { margin: 0 0 8px 0; font-size: 13px; }
    .status { padding: 6px 10px; border-radius: 4px; font-weight: 500; }
    .status.connected { background: #e6f4ea; color: #1e7e34; }
    .status.disconnected { background: #fdecea; color: #c5221f; }
    .hint { color: #666; margin-top: 10px; font-size: 11px; line-height: 1.4; }
  </style>
</head>
<body>
  <h3>Variable Bridge</h3>
  <div id="status" class="status disconnected">Connecting...</div>
  <div class="hint">Keep this window open while Claude Code is running. The bridge resolves Color Variables from the active Figma file on demand.</div>
  <script>${uiJs}</script>
</body>
</html>
`;

writeFileSync(resolve(distDir, 'ui.html'), html, 'utf8');

console.log('✓ Variable Bridge plugin built');
console.log('  dist/code.js');
console.log('  dist/ui.html');
