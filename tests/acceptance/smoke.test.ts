import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const distDir = path.join(root, 'dist');

describe('acceptance smoke tests (build artifacts, subpath safety & PWA)', () => {
  it('generates dist/index.html with strictly relative asset paths (GitHub Pages subpath safe)', () => {
    const indexPath = path.join(distDir, 'index.html');
    expect(fs.existsSync(indexPath)).toBe(true);
    const html = fs.readFileSync(indexPath, 'utf8');
    expect(html).toContain('掼蛋学院');
    expect(html).toContain('manifest.webmanifest');
    // Must not use root-absolute /assets/ which breaks under /guandan-academy/
    expect(html).not.toMatch(/(src|href)="\/assets\//);
    expect(html).toMatch(/(src|href)="\.\/assets\//);
  });

  it('ships valid PWA manifest, icons, and offline Service Worker in dist/', () => {
    const manifestPath = path.join(distDir, 'manifest.webmanifest');
    expect(fs.existsSync(manifestPath)).toBe(true);
    const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8')) as {
      name: string;
      start_url: string;
      display: string;
      icons: { src: string }[];
    };
    expect(manifest.name).toContain('掼蛋学院');
    expect(manifest.start_url).toBe('./');
    expect(manifest.display).toBe('standalone');
    expect(manifest.icons.length).toBeGreaterThanOrEqual(2);

    for (const icon of manifest.icons) {
      const resolved = path.join(distDir, icon.src.replace(/^\.\//, ''));
      expect(fs.existsSync(resolved)).toBe(true);
    }

    const swPath = path.join(distDir, 'sw.js');
    expect(fs.existsSync(swPath)).toBe(true);
    const sw = fs.readFileSync(swPath, 'utf8');
    expect(sw).toContain('caches.open');
    expect(sw).toContain('./index.html');
  });

  it('includes the authoritative Guandan rules specification document', () => {
    const rulesPath = path.join(root, 'docs', 'GUANDAN_RULES.md');
    expect(fs.existsSync(rulesPath)).toBe(true);
    const md = fs.readFileSync(rulesPath, 'utf8');
    expect(md).toContain('逢人配');
    expect(md).toContain('同花顺');
    expect(md).toContain('抗贡');
  });
});
