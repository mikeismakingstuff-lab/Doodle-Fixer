const path = require('path');
const { getDefaultConfig } = require('expo/metro-config');

const projectRoot = __dirname;
// Two levels up → workspace root (contains lib/, artifacts/, node_modules/, …)
const workspaceRoot = path.resolve(projectRoot, '../..');

const config = getDefaultConfig(projectRoot);

// ── Watch folders ─────────────────────────────────────────────────────────────
// Watch lib/ (shared workspace packages) and node_modules/ (all pnpm deps)
// explicitly, rather than all of workspaceRoot.
//
// Watching the whole workspaceRoot pulls in .local/share/pnpm/_tmp_* directories
// that pnpm creates and immediately deletes during `pnpm add`, causing Metro's
// FallbackWatcher to crash with ENOENT.  The _tmp_ dirs live under .local/ —
// NOT under node_modules/ — so watching these two subdirectories is safe.
config.watchFolders = [
  path.resolve(workspaceRoot, 'lib'),
  path.resolve(workspaceRoot, 'node_modules'),
];

// ── Resolver ──────────────────────────────────────────────────────────────────
// Look in the workspace node_modules first, then the project's own.
config.resolver.nodeModulesPaths = [
  path.resolve(workspaceRoot, 'node_modules'),
  path.resolve(projectRoot, 'node_modules'),
];

module.exports = config;
