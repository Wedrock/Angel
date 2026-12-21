import { defineConfig } from "vite";
import { viteSingleFile } from "vite-plugin-singlefile";

// Junta tudo em um único index.html, que abre com dois cliques.
export default defineConfig({ plugins: [viteSingleFile()] });
