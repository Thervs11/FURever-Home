const fs = require('node:fs');
const path = require('node:path');

const interopPackage = require('react-native-css-interop/package.json');
if (interopPackage.version !== '0.2.7') {
  throw new Error(`Expected react-native-css-interop@0.2.7, found ${interopPackage.version}. Review the ImageBackground deprecation patch.`);
}

const runtimePath = require.resolve('react-native-css-interop/dist/runtime/components.js');
const runtimeSource = fs.readFileSync(runtimePath, 'utf8');
const mapping = /\(0, api_1\.remapProps\)\(react_native_1\.ImageBackground, \{\s*className: "style",\s*imageClassName: "imageStyle",\s*\}\);\r?\n?/;

if (!mapping.test(runtimeSource)) {
  if (runtimeSource.includes('react_native_1.ImageBackground')) {
    throw new Error('The react-native-css-interop ImageBackground mapping changed; review the patch before reinstalling.');
  }
  console.log('react-native-css-interop ImageBackground mapping is already absent.');
  process.exit(0);
}

fs.writeFileSync(runtimePath, runtimeSource.replace(mapping, ''), 'utf8');
console.log(`Removed the unused ImageBackground mapping from ${path.relative(process.cwd(), runtimePath)}.`);
