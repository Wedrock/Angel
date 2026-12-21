# Angel

Animação de lírios feitos de pedrinhas brilhantes, gerada só com Python. O painel de baixo mostra o próprio código das flores sendo digitado.

## Como gerar o vídeo

Precisa do `ffmpeg` e da fonte JetBrains Mono (o caminho fica em `FONTE`, no `painel_codigo.py`).

```bash
pip install -r requirements.txt
python renderizar.py lirios.mp4
```

## Arquivos

- `flores.py`: forma, abertura e cores dos lírios
- `cenario.py`: caules, folhas, capim e fumaça
- `painel_codigo.py`: código sendo digitado
- `renderizar.py`: pedrinhas, brilho, estrelas e gravação do vídeo
- `matematica.py`: funções usadas pelos outros arquivos

Para mudar a cor das flores, edite `ROSA`, `VINHO` e `LILAS` no começo de `flores.py`.
