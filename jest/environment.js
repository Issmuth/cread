// Jest environment: jest-expo's React Native environment plus a CanvasKit
// instance, which the official React Native Skia mock needs (81.4).
// See https://shopify.github.io/react-native-skia/docs/getting-started/installation#testing-with-jest
const path = require('node:path');
const ExpoNativeEnvironment = require('jest-expo/src/preset/nativeEnvironment');

const skiaDir = path.dirname(require.resolve('@shopify/react-native-skia/package.json'));
const CanvasKitInit = require(
  require.resolve('canvaskit-wasm/bin/full/canvaskit', { paths: [skiaDir] })
);

// One CanvasKit per worker: compiling the wasm for every test file is slow.
let canvasKit;

class CreadTestEnvironment extends ExpoNativeEnvironment {
  async setup() {
    await super.setup();
    canvasKit ??= CanvasKitInit({});
    this.global.CanvasKit = await canvasKit;
  }
}

module.exports = CreadTestEnvironment;
module.exports.TestEnvironment = CreadTestEnvironment;
