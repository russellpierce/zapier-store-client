import resolve from '@rollup/plugin-node-resolve';
import commonjs from '@rollup/plugin-commonjs';

export default {
  input: 'dist/index.js',
  output: {
    file: 'dist/zapier-store-client.js',
    format: 'umd',
    name: 'ZapierStoreClient',
    exports: 'named',
  },
  plugins: [
    resolve({
      preferBuiltins: false,
      browser: true,
    }),
    commonjs(),
  ],
  external: [], // No external dependencies for browser bundle
};
