# Angel

Um jardim de lírios brilhantes que nasce no navegador. Tudo é desenhado ao vivo por código, com TypeScript e WebGL 2, sem vídeo nem imagem.

- **Tocar:** os lírios por perto balançam, fecham e reabrem as pétalas, e saem brilhos.
- **Arrastar:** as flores e o capim seguem o dedo ou o mouse.

## Como rodar

```bash
npm install
npm run dev
```

`npm run build` gera um único arquivo, `dist/index.html`, que abre com dois cliques.

## Arquivos

- `src/jardim.ts`: onde fica cada flor e cada fio de capim
- `src/flores.ts`: forma e abertura dos lírios
- `src/plantas.ts`: caules, folhas e capim
- `src/toque.ts`: reação ao toque e brilhos
- `src/shaders.ts`: cores das pétalas, fumaça, pedrinhas e estrelas
- `src/renderizador.ts`: conversa com a placa de vídeo
- `src/main.ts`: tamanho da tela, toque e animação

Para mudar as cores das flores, edite `CLARAS`, `ESCURAS` e `REFLEXOS` no `src/shaders.ts`.
