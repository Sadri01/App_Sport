// Assemble la démo en une seule page HTML (sans base de données), pratique à envoyer pour un essai.
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
const dir = 'dist-demo/assets/';
const files = readdirSync(dir);
const js = readFileSync(dir + files.find((f) => f.endsWith('.js')), 'utf8').replaceAll('</script', '<\\/script');
const css = readFileSync(dir + files.find((f) => f.endsWith('.css')), 'utf8');
writeFileSync(
  'dist-demo/demo.html',
  `<!DOCTYPE html>\n<html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover"><title>SportPotes démo</title><meta name="claude:search" content="Mobile demo of a French and English fitness app for a group of friends: body score, shared goals, workout planner with animated exercise figures, interval timer and group challenges. All people and figures shown are sample data."><style>${css}</style></head><body><div id="root"></div><script type="module">${js}</script></body></html>\n`,
);
