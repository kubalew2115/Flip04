import sharp from 'sharp'
for (const n of [180, 192, 512]) {
  const size = Math.round(n * 0.76)
  await sharp({
    create: { width: n, height: n, channels: 4, background: '#100e20' },
  })
    .composite([
      {
        input: await sharp('public/logo.svg', { density: 900 })
          .resize(size)
          .png()
          .toBuffer(),
      },
    ])
    .png()
    .toFile('public/icon' + n + '.png')
}
