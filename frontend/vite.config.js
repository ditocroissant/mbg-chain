import { fileURLToPath } from 'node:url';
import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';

// Aplikasi memanggil blockchain lewat /rpc (proxy ke node), jadi tidak ada masalah CORS
// dan HP di jaringan yang sama juga bisa memakai aplikasi (npm run app:host).
// Alamat node dibaca dari RPC_URL di file .env folder mbg-chain (default Ganache lokal port 8545).
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, fileURLToPath(new URL('..', import.meta.url)), '');
  const RPC_URL = env.RPC_URL || process.env.RPC_URL || 'http://127.0.0.1:8545';
  const proxy = { '/rpc': { target: RPC_URL, changeOrigin: true, rewrite: (p) => p.replace(/^\/rpc/, '') } };
  return {
    plugins: [react()],
    resolve: { alias: { '@client': fileURLToPath(new URL('../client/mbgchain.js', import.meta.url)) } },
    server: { port: 5173, proxy },
    preview: { port: 4173, proxy },
    build: { chunkSizeWarningLimit: 1200 }, // web3.js memang besar (~1 MB); wajar untuk prototype
  };
});
