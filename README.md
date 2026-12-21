# Angel

Lírios de pedrinhas brilhantes que nascem e desabrocham no navegador. Tudo é desenhado ao vivo por código, com TypeScript e WebGL 2, sem vídeo nem imagem. As flores acompanham o mouse, e o painel mostra o próprio código delas sendo digitado.

## Como rodar

```bash
npm install
npm run dev
```

`npm run build` gera um único arquivo, `dist/index.html`, que abre com dois cliques.

## Arquivos

- `src/flores.ts`: forma, abertura e posição dos lírios
- `src/plantas.ts`: caules, folhas e capim
- `src/shaders.ts`: cores das pétalas, fumaça, pedrinhas, brilho e estrelas
- `src/renderizador.ts`: conversa com a placa de vídeo
- `src/painelCodigo.ts`: código sendo digitado
- `src/main.ts`: tamanho da tela, mouse e animação

Para mudar a cor das flores, edite `ROSA`, `VINHO` e `LILAS` em `FRAGMENTO_PETALA`, no `src/shaders.ts`.
