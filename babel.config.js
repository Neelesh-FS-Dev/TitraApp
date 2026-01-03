/** @type {import('react-native-worklets/plugin').PluginOptions} */
const workletsPluginOptions = {
  // Your custom options.
};

module.exports = {
  presets: ['module:@react-native/babel-preset'],
  plugins: [
    ['react-native-worklets/plugin', workletsPluginOptions],
    '@babel/plugin-transform-export-namespace-from',
    // Remove 'react-native-reanimated/plugin' if it's already in the preset
  ],
};
