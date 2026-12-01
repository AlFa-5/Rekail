
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig({
    plugins: [react(), tailwindcss()],
    server: {
        host: '0.0.0.0',
        proxy: {
            '/api': {
                target: 'http://localhost:8080',
                changeOrigin: true,
                rewrite: (path) => '/rekail_back' + path,
            },
            '/signal': {
                target: 'ws://localhost:8080',
                ws: true,
                changeOrigin: true,
                rewrite: (path) => '/rekail_back' + path,
            },
        },
    },
})
