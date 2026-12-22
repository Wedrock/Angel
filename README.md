# Angel

Um jardim de lírios brilhantes que nasce no navegador. Tudo é desenhado ao vivo por código, com TypeScript e WebGL 2, sem vídeo nem imagem.

- **Tocar:** os lírios por perto balançam, fecham e reabrem as pétalas, e saem brilhos.
- **Arrastar:** as flores e o capim seguem o dedo ou o mouse.

## Como rodar

```bash
npm install
npm run dev
```

## Como publicar

O site fica em https://wedrock.github.io/Angel/. O GitHub Pages publica o `index.html` da raiz, que é gerado pelo build: não edite esse arquivo à mão. Depois de mudar algo na pasta `jardim`, rode:

```bash
npm run build
```

Então faça commit e push, incluindo o `index.html` atualizado.

## Arquivos

- `jardim/src/jardim.ts`: onde fica cada flor e cada fio de capim
- `jardim/src/flores.ts`: forma e abertura dos lírios
- `jardim/src/plantas.ts`: caules, folhas e capim
- `jardim/src/toque.ts`: reação ao toque e brilhos
- `jardim/src/shaders.ts`: cores das pétalas, fumaça, pedrinhas e estrelas
- `jardim/src/renderizador.ts`: conversa com a placa de vídeo
- `jardim/src/main.ts`: tamanho da tela, toque e animação

Para mudar as cores das flores, edite `CLARAS`, `ESCURAS` e `REFLEXOS` no `jardim/src/shaders.ts`.
