import { readFileSync, existsSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import path from 'node:path';

const root = process.cwd();

// 1. Validate published-content.json syntax
const contentPath = path.join(root, 'public', 'content', 'published-content.json');
try {
  const raw = readFileSync(contentPath, 'utf8');
  const parsed = JSON.parse(raw);
  if (!parsed || typeof parsed !== 'object') {
    throw new Error('published-content.json must be a JSON object.');
  }
  console.log('✓ Validated public/content/published-content.json');
} catch (err) {
  console.error('✗ Invalid public/content/published-content.json:', err.message);
  process.exit(1);
}

// 2. Run production build with VITE_BASE_PATH=./ (matching .github/workflows/deploy.yml)
const viteBin = path.join(root, 'node_modules', 'vite', 'bin', 'vite.js');
try {
  execFileSync(process.execPath, [viteBin, 'build'], {
    cwd: root,
    stdio: 'inherit',
    env: { ...process.env, VITE_BASE_PATH: './' },
  });
} catch {
  console.error('✗ Vite production build failed.');
  process.exit(1);
}

// 3. Verify expected build outputs & relative GitHub Pages paths
const requiredPages = ['index.html', 'leaderboard.html', 'poster.html', 'admin.html'];
for (const page of requiredPages) {
  const full = path.join(root, 'dist', page);
  if (!existsSync(full)) {
    console.error(`✗ Missing expected build output: dist/${page}`);
    process.exit(1);
  }
  const html = readFileSync(full, 'utf8');
  if (!html.includes('./assets/')) {
    console.error(`✗ dist/${page} does not contain relative ./assets/ paths.`);
    process.exit(1);
  }
}

const contentOut = path.join(root, 'dist', 'content', 'published-content.json');
if (!existsSync(contentOut)) {
  console.error('✗ Missing expected build output: dist/content/published-content.json');
  process.exit(1);
}

const requiredPacks = [
  'assets/packs/kenney-pixel-platformer/tilemap_packed.png',
  'assets/packs/kenney-pixel-platformer-industrial/tilemap_packed.png',
  'assets/packs/oga-christmas-village/main-tree.png',
  'assets/packs/kenney-music-jingles/jingles_NES13.ogg',
  'assets/packs/oga-8bit-sfx/Jump__001.ogg',
  'assets/packs/oga-christmas-music/JingleBells_0.mp3',
];
for (const rel of requiredPacks) {
  if (!existsSync(path.join(root, 'dist', rel))) {
    console.error(`✗ Missing expected CC0 asset pack in dist/${rel}`);
    process.exit(1);
  }
}

console.log('✓ Pre-push verification passed! All 4 pages, CC0 packs, and assets in ./dist are ready for GitHub Pages.');
