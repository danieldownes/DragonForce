import { readFileSync, statSync, writeFileSync } from 'node:fs'

// Keep the notices with the deployed files, including the downloadable build.
const notes = [
  'Dragon Force · Sheffield Hallam University · 2004',
  'Adrian Ashley, Daniel Downes, Jonathan Haynes and Javid Mahdavi',
  'Project and original asset credits — https://github.com/danieldownes/DragonForce/tree/main/third-party',
  'Engine — Spacecraft Engine Loop 01 by Tim_Verberne (CC0 1.0)',
  'https://freesound.org/people/Tim_Verberne/sounds/488959/',
  'Jump audio — e1.wav by Aaron R. Swindle',
]
for (const name of ['three', '@fontsource/orbitron', '@fontsource/barlow-condensed']) {
  notes.push('', name, readFileSync('node_modules/' + name + '/LICENSE', 'utf8'))
}
writeFileSync('dist/credits.txt', notes.join('\n') + '\n')

// Pages serves the entry point below /DragonForce/. Reject absolute paths
// or missing files before replacing the working site.
const html = readFileSync('dist/index.html', 'utf8')
for (const [, path] of html.matchAll(/(?:src|href)="([^"]+)"/g)) {
  if (!path.startsWith('./') || !statSync('dist/' + path).size)
    throw new Error('Invalid release asset path ' + path)
}
