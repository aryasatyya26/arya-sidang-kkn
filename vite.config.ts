import { readFileSync } from 'node:fs'
import path from 'node:path'
import { defineConfig, type Plugin, type PluginOption } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { viteSingleFile } from 'vite-plugin-singlefile'

export default defineConfig(({ command }) => {
  const plugins: PluginOption[] = [react(), tailwindcss()]

  if (command === 'build') {
    const model = readFileSync(path.resolve(process.cwd(), 'public/models/scene-models.glb'))
    const favicon = readFileSync(path.resolve(process.cwd(), 'public/favicon.png'))
    const embeddedModel = `data:model/gltf-binary;base64,${model.toString('base64')}`
    const embeddedFavicon = `data:image/png;base64,${favicon.toString('base64')}`

    const inlinePublicAssets: Plugin = {
      name: 'inline-public-assets',
      transformIndexHtml(html) {
        return html
          .replace('href="./favicon.png"', `href="${embeddedFavicon}"`)
          .replace(
            '</body>',
            `<script id="embedded-earth-model" type="application/octet-stream">${embeddedModel}</script></body>`,
          )
      },
    }

    plugins.push(inlinePublicAssets, viteSingleFile())
  }

  return {
    base: './',
    build: {
      sourcemap: false,
      assetsDir: 'assets',
      copyPublicDir: command !== 'build',
    },
    plugins,
    resolve: {
      alias: {
        '@': path.resolve(process.cwd(), './src'),
      },
    },
    server: {
      host: '0.0.0.0',
      port: 8443,
      strictPort: true,
    },
    preview: {
      host: '0.0.0.0',
      port: 8443,
    },
  }
})
