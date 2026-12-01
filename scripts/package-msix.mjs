#!/usr/bin/env node
// Stages the contents of the Microsoft Store package: the built tsmap.exe, the files tauri.conf.json bundles with the
// app, and the package manifest carrying the Store version number. Run after `tauri build --no-bundle` for Windows;
// `.github/workflows/store.yml` then makes the icons and packs the folder with Microsoft's winapp CLI.
//
// Usage: node scripts/package-msix.mjs [--release-dir <dir holding tsmap.exe>] [--out <folder to fill>]

import { execFileSync } from 'node:child_process';
import { appendFileSync, copyFileSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const TARGET = 'x86_64-pc-windows-msvc';
const PLACEHOLDER = 'Version="0.0.0.0"';

/**
 * The Store's form of an app version. The Store requires a first part of 1 or more and a fourth part of 0, and a
 * number that rises with each release: (major + 1).minor.patch.0, so 0.3.0 is 1.3.0.0 and 1.0.0 is 2.0.0.0.
 */
export function storeVersion(version) {
  const match = /^(\d+)\.(\d+)\.(\d+)$/.exec(version);
  if (!match) throw new Error(`"${version}" is not a release version (major.minor.patch)`);
  const [major, minor, patch] = match.slice(1).map(Number);
  const parts = [major + 1, minor, patch, 0];
  if (parts.some((p) => p > 65535)) throw new Error(`"${version}" has a part too large for the Store`);
  return parts.join('.');
}

/** The manifest with the Store version in its placeholder. */
export function stampManifest(xml, version) {
  if (xml.split(PLACEHOLDER).length !== 2) {
    throw new Error(`The manifest must hold ${PLACEHOLDER} exactly once`);
  }
  return xml.replace(PLACEHOLDER, `Version="${storeVersion(version)}"`);
}

function releaseDir() {
  // Asked of Cargo, since the build folder can be moved by configuration.
  const metadata = JSON.parse(execFileSync('cargo', ['metadata', '--format-version', '1', '--no-deps'], { cwd: ROOT, encoding: 'utf8', maxBuffer: 1 << 26 }));
  return join(metadata.target_directory, TARGET, 'release');
}

function stage(from, out) {
  const read = (path) => readFileSync(join(ROOT, path), 'utf8');
  const { version } = JSON.parse(read('package.json'));
  const resources = JSON.parse(read('src-tauri/tauri.conf.json')).bundle.resources;
  // The { source: name } form, which is what puts each file beside the executable (see bundled_resource.rs).
  if (Array.isArray(resources)) throw new Error('bundle.resources must be the { "source": "name" } form');

  const exe = join(from, 'tsmap.exe');
  if (!existsSync(exe)) throw new Error(`${exe} is not there. Build it first: npm run tauri build -- --target ${TARGET} --no-bundle`);

  rmSync(out, { recursive: true, force: true });
  mkdirSync(join(out, 'Assets'), { recursive: true });
  copyFileSync(exe, join(out, 'tsmap.exe'));
  for (const [source, name] of Object.entries(resources)) {
    mkdirSync(dirname(join(out, name)), { recursive: true });
    copyFileSync(resolve(ROOT, 'src-tauri', source), join(out, name));
  }
  writeFileSync(join(out, 'Package.appxmanifest'), stampManifest(read('src-tauri/windows-store/Package.appxmanifest'), version));
  return { version, store: storeVersion(version) };
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const option = (name) => {
    const at = process.argv.indexOf(name);
    return at === -1 ? undefined : process.argv[at + 1];
  };
  try {
    const from = resolve(option('--release-dir') ?? releaseDir());
    const out = resolve(option('--out') ?? join(ROOT, 'target', 'msix', 'content'));
    const { version, store } = stage(from, out);
    const name = `tsmap-${version}-windows-x64.msix`;
    console.log(`Staged tsmap ${version} (Store version ${store}) in ${out}`);
    // For the workflow's later steps.
    if (process.env.GITHUB_OUTPUT) appendFileSync(process.env.GITHUB_OUTPUT, `content=${out}\npackage=${name}\n`);
  } catch (error) {
    console.error(`package-msix: ${error.message}`);
    process.exit(1);
  }
}
