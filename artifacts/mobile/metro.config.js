const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);

// Exclude Expo module Android Maven repo temp directories from the file watcher.
// These are created and cleaned up by postinstall scripts and cause ENOENT
// crashes when Metro tries to watch them.
config.watchFolders = (config.watchFolders ?? []).filter(
  (f) => !f.includes('_tmp_'),
);

const { resolver } = config;
resolver.blockList = [
  ...(resolver.blockList ? [resolver.blockList].flat() : []),
  /node_modules\/.*_tmp_.*\//,
];

module.exports = config;
