// Bundles the page scripts into docs/assets. `node site/build.mjs`
import { build } from 'esbuild';
import { fileURLToPath } from 'node:url';
const here = fileURLToPath(new URL('.', import.meta.url)), out = here + '../docs/assets/';
const common = { bundle: true, format: 'esm', minify: true, target: ['chrome107', 'firefox115', 'safari16.4'], legalComments: 'none', logLevel: 'info', nodePaths: (process.env.NODE_PATH || '').split(':').filter(Boolean) };
await build({ ...common, entryPoints: [here + 'src/hunt.js'], outfile: out + 'hunt.js', external: ['./scene.js'] });
await build({ ...common, entryPoints: [here + 'src/scene.js'], outfile: out + 'scene.js', banner: { js: '/* three.js, MIT licence, https://threejs.org/license */' } });
