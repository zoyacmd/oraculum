const { spawn } = require('node:child_process');
const path = require('node:path');
const http = require('node:http');

const isProd = process.argv.includes('--prod');
const isSmoke = process.argv.includes('--smoke-test');

function checkPort(url) {
  return new Promise((resolve) => {
    const req = http.get(url, (res) => {
      res.resume();
      resolve(true);
    });
    req.on('error', () => resolve(false));
    req.setTimeout(1200, () => {
      req.destroy();
      resolve(false);
    });
  });
}

async function run() {
  const electronBin = require('electron');
  const mainPath = path.join(__dirname, 'main.cjs');
  const args = [mainPath];
  if (isProd) args.push('--prod');
  if (isSmoke) args.push('--smoke-test');

  if (!isProd) {
    const up = await checkPort('http://localhost:5173');
    if (!up) {
      console.error('Vite dev server is not running on http://localhost:5173.');
      console.error('Start it first with `npm run dev`, or run `npm run desktop:prod` after `npm run build`.');
      process.exit(1);
    }
  }

  const child = spawn(electronBin, args, {
    stdio: 'inherit',
    windowsHide: false,
  });

  child.on('exit', (code) => process.exit(code ?? 0));
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
