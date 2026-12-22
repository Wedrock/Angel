import { defineConfig } from "vite";
import { viteSingleFile } from "vite-plugin-singlefile";

// O GitHub Pages publica a raiz do repositório, então o build gera
// um único index.html lá, sem apagar os outros arquivos.
export default defineConfig({
  root: "jardim",
  build: { outDir: "..", emptyOutDir: false },
  plugins: [viteSingleFile()],
});
