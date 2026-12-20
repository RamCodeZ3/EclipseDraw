import { expect, it } from 'vitest'
import { hexToHsv, hsvToHex } from './palette'

it('a color survives the round trip through the picker', () => {
  for (const hex of ['#000000', '#ffffff', '#ffd21f', '#1e90ff', '#2fa58c', '#c765b8', '#808080', '#ff0000']) {
    expect(hsvToHex(hexToHsv(hex))).toBe(hex)
  }
})
