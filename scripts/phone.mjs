import { readFileSync } from 'node:fs'
import { preview } from 'vite'
const [, , cert, key, host] = process.argv
if (!cert || !key || !host)
  throw Error('Podaj plik certyfikatu, klucz i adres IP sieci lokalnej.')
const server = await preview({
  preview: {
    host,
    port: 4173,
    strictPort: true,
    https: { cert: readFileSync(cert), key: readFileSync(key) },
  },
})
server.printUrls()
