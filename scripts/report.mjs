import { createReportEngine } from './engine.mjs';
import { readFileSync } from 'node:fs';
import Ajv from 'ajv';

const ajv = new Ajv({ allErrors: true });
const validators = ['report', 'stats'].map((name) =>
  ajv.compile(
    JSON.parse(
      readFileSync(new URL('../schema/' + name + '.schema.json', import.meta.url), 'utf8'),
    ),
  ),
);
export const { derive, render } = createReportEngine(validators, (errors) =>
  ajv.errorsText(errors),
);
