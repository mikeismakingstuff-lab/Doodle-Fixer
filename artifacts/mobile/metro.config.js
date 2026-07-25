const path = require('path');
const { getDefaultConfig } = require('expo/metro-config');

const projectRoot = __dirname;
// Two levels up → workspace root (contains lib/, artifacts/, etc.)
const workspaceRoot = path.resolve(projectRoot, '../..');

const config = getDefaultConfig(projectRoot);

// ── Watch folders ─────────────────────────────────────────────────────────────
// Tell Metro to watch the entire workspace root so it picks up changes in
// shared libs (lib/api-client-react, lib/api-spec, …) without a full restart.
config.watchFolders = [
  workspaceRoot,
  // Preserve any extra folders already set, but strip pnpm _tmp_ artifacts.
  ...(config.watchFolders ?? []).filter((f) => !f.includes('_tmp_')),
];

// ── Resolver ──────────────────────────────────────────────────────────────────
// 1. Look in the workspace node_modules first, then the project's own.
config.resolver.nodeModulesPaths = [
  path.resolve(workspaceRoot, 'node_modules'),
  path.resolve(projectRoot, 'node_modules'),
];

// 2. Block pnpm Android Maven repo temp directories that don't exist on disk
//    (they cause ENOENT crashes in the FallbackWatcher).
config.resolver.blockList = [
  ...(config.resolver.blockList
    ? [config.resolver.blockList].flat()
    : []),
  /node_modules\/.*_tmp_.*\//,
];

module.exports = config;
