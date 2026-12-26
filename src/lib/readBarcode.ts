// Copyright © 2026 Bram Van Den Ackerveken (https://github.com/ackervekenbm)
// SPDX-License-Identifier: AGPL-3.0-or-later

import { prepareZXingModule, readBarcodes } from 'zxing-wasm/reader'
import wasm from 'zxing-wasm/reader/zxing_reader.wasm?url'

const LONGEST_SIDE = 2000 // sharp enough for the bars, and quick on a phone

/** The photo's pixels, read by the browser: it knows every format its own camera makes. */
async function pixels(photo: Blob): Promise<ImageData> {
  const image = await createImageBitmap(photo)
  const scale = Math.min(1, LONGEST_SIDE / Math.max(image.width, image.height))
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(image.width * scale)
  canvas.height = Math.round(image.height * scale)
  const context = canvas.getContext('2d')!
  context.drawImage(image, 0, 0, canvas.width, canvas.height)
  image.close()
  return context.getImageData(0, 0, canvas.width, canvas.height)
}

/** The barcode in a photo, or null. Loaded only when somebody scans: it is a megabyte. */
export async function readBarcode(photo: Blob): Promise<string | null> {
  // Its own default is a copy on another server.
  prepareZXingModule({ overrides: { locateFile: (path: string, prefix: string) => (path.endsWith('.wasm') ? wasm : prefix + path) } })
  const found = await readBarcodes(await pixels(photo), { formats: ['EAN13', 'EAN8', 'UPCA', 'UPCE'], tryHarder: true, maxNumberOfSymbols: 1 })
  return found[0]?.text ?? null
}
