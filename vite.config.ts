import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig({
    plugins: [react(), tailwindcss()],

    server: {
        host: '0.0.0.0',
        port: 5173,

        proxy: {
            // Requêtes HTTP vers le backend Java
            '/api': {
                target: 'http://localhost:8080',
                changeOrigin: true,
                rewrite: (path) => '/rekail_back' + path,
            },

            // Connexion WebSocket pour les appels vidéo
            '/signal': {
                target: 'ws://localhost:8080',
                changeOrigin: true,
                ws: true,
                rewrite: (path) => '/rekail_back' + path,
            },
        },
    },
})