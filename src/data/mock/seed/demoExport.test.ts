import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';

import { DEMO_INSTANT, demoExport } from './demoExport';

const FILE = path.resolve(__dirname, '../../../../scripts/generated/demo-seed.json');

/**
 * The Seed_Data reads local days in the process's own zone, which cannot be changed reliably once the
 * process runs, so the file is built and checked only where the machine keeps Addis Ababa's time at the
 * Demo_Date (UTC+3), as the Prototype's sample data does.
 */
const inDemoZone = new Date(DEMO_INSTANT).getTimezoneOffset() === -180;

describe('the demo seed export for the backend (backend task 17.1)', () => {
  (inDemoZone ? it : it.skip)('matches scripts/generated/demo-seed.json (npm run demo:export rewrites it)', () => {
    const text = `${JSON.stringify(demoExport(), null, 1)}\n`;
    if (process.env.npm_lifecycle_event === 'demo:export') {
      mkdirSync(path.dirname(FILE), { recursive: true });
      writeFileSync(FILE, text, 'utf8');
    }
    expect(existsSync(FILE)).toBe(true);
    // Git may check the file out with CRLF line ends
    expect(readFileSync(FILE, 'utf8').replace(/\r\n/g, '\n')).toBe(text);
  });
});
