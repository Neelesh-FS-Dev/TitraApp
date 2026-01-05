/** @type {import('react-native-worklets/plugin').PluginOptions} */
const workletsPluginOptions = {
  // custom options if needed
};

module.exports = {
  presets: ['module:@react-native/babel-preset'],
  plugins: [
    [
      'module-resolver',
      {
        root: ['./'],
        alias: {
          '@src': './src',
        },
        extensions: ['.js', '.jsx', '.ts', '.tsx', '.json'],
      },
    ],

    '@babel/plugin-transform-export-namespace-from',

    // ⚠️ MUST be LAST
    ['react-native-worklets/plugin', workletsPluginOptions],
  ],
};
