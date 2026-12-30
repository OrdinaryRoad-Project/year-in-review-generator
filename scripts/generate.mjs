import { fail, reportSummary, save } from './inputs.mjs';
import { prepare } from './prepare.mjs';
import { assets, template } from './assets.mjs';
import { compose } from './engine.mjs';
import { derive, render } from './report.mjs';

async function main() {
  const input = await prepare('npm run generate --');
  if (!input) return;
  const { values, report, stats } = input;
  const { fields, data } = derive(report, stats, values.lang);
  const html = compose({ render }, template(), fields, data, () => assets());
  await save(values, html);
  console.log(
    reportSummary(fields, values.lang, values.summary ? data : undefined, Boolean(values.profiles)),
  );
}

main().catch(fail);
