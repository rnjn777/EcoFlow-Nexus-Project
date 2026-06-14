import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import fs from 'fs';
import path from 'path';

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    {
      name: 'serve-legacy-modules',
      configureServer(server) {
        server.middlewares.use('/modules', (req, res, next) => {
          // Serve files from the parent directory (protex_hackathon root)
          const urlPath = req.url.split('?')[0]; 
          const filePath = path.join(__dirname, '..', urlPath);
          
          if (fs.existsSync(filePath) && fs.statSync(filePath).isFile()) {
            const ext = path.extname(filePath);
            const mimeTypes = {
              '.html': 'text/html',
              '.js': 'text/javascript',
              '.css': 'text/css',
              '.png': 'image/png',
              '.jpg': 'image/jpeg',
              '.svg': 'image/svg+xml',
              '.json': 'application/json',
              '.geojson': 'application/json',
              '.ttf': 'font/ttf',
              '.woff': 'font/woff',
              '.woff2': 'font/woff2'
            };
            if (mimeTypes[ext]) {
              res.setHeader('Content-Type', mimeTypes[ext]);
            }
            res.end(fs.readFileSync(filePath));
          } else {
            next();
          }
        });
      }
    }
  ],
});
