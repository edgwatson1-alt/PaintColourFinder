import { expect, test } from 'vitest'
import pkg from '../../package.json'
import { RELEASES, VERSION } from '../../src/data/releases.js'

// package.json can't hold "2.01", so the app's 2.01 is written there as 2.1.0.
const asPackageVersion = (version) => {
  const [major, minor] = version.split('.')
  return `${major}.${Number(minor)}.0`
}

test('package.json is kept in step with the app version', () => {
  expect(pkg.version).toBe(asPackageVersion(VERSION))
})

test('versions go up by 0.01, newest first', () => {
  const hundredths = RELEASES.map(r => Math.round(Number(r.version) * 100))
  hundredths.slice(1).forEach((h, i) => expect(hundredths[i] - h).toBe(1))
})
