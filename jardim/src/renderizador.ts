import { Malha } from "./malha";
import * as shaders from "./shaders";

interface Alvo {
  textura: WebGLTexture;
  quadro: WebGLFramebuffer;
  memoria: WebGLRenderbuffer | null;
  largura: number;
  altura: number;
}

interface Cena {
  petalas: Malha;
  solidos: Malha;
  segundos: number;
  fase: number;
}

type NomeAlvo = "cena" | "pedras" | "rascunho" | "brilhoCurto" | "brilhoLongo";

const AMOSTRAS = 2;

export class Renderizador {
  private gl: WebGL2RenderingContext;
  private programas;
  private alvos: Record<NomeAlvo, Alvo> | null = null;
  private grade: number[] = [1, 1];
  private cena: number[] = [1, 1];
  private vertices: WebGLBuffer;
  private indices: WebGLBuffer;

  constructor(private canvas: HTMLCanvasElement) {
    const gl = canvas.getContext("webgl2", { antialias: false });
    if (!gl) throw new Error("Este navegador não tem WebGL 2.");
    this.gl = gl;

    this.programas = {
      fumaca: this.criarPrograma(shaders.VERTICE_TELA, shaders.FRAGMENTO_FUMACA),
      solido: this.criarPrograma(shaders.VERTICE_SOLIDO, shaders.FRAGMENTO_SOLIDO),
      petala: this.criarPrograma(shaders.VERTICE_PETALA, shaders.FRAGMENTO_PETALA),
      pedras: this.criarPrograma(shaders.VERTICE_TELA, shaders.FRAGMENTO_PEDRAS),
      borrao: this.criarPrograma(shaders.VERTICE_TELA, shaders.FRAGMENTO_BORRAO),
      final: this.criarPrograma(shaders.VERTICE_TELA, shaders.FRAGMENTO_FINAL),
    };
    this.vertices = gl.createBuffer();
    this.indices = gl.createBuffer();
  }

  /** Refaz as imagens internas quando a tela muda de tamanho. */
  ajustar(colunas: number, linhas: number, cena: number[]) {
    const { gl } = this;
    for (const alvo of Object.values(this.alvos ?? {})) {
      gl.deleteTexture(alvo.textura);
      gl.deleteFramebuffer(alvo.quadro);
      gl.deleteRenderbuffer(alvo.memoria);
    }
    this.grade = [colunas, linhas];
    this.cena = cena;
    this.alvos = {
      cena: this.criarAlvo(colunas * AMOSTRAS, linhas * AMOSTRAS, true),
      pedras: this.criarAlvo(colunas, linhas),
      rascunho: this.criarAlvo(colunas, linhas),
      brilhoCurto: this.criarAlvo(colunas, linhas),
      brilhoLongo: this.criarAlvo(colunas, linhas),
    };
  }

  desenhar({ petalas, solidos, segundos, fase }: Cena) {
    const { gl, programas, alvos, cena, grade } = this;
    if (!alvos) return;

    this.preencher(programas.fumaca, alvos.cena, { segundos, fase, cena });
    gl.clear(gl.DEPTH_BUFFER_BIT);
    gl.enable(gl.DEPTH_TEST);
    gl.useProgram(programas.solido);
    this.definirValores(programas.solido, { cena });
    this.desenharMalha(programas.solido, solidos, [3, 3]);
    gl.useProgram(programas.petala);
    this.definirValores(programas.petala, { fase, cena });
    this.desenharMalha(programas.petala, petalas, [3, 3, 3]);
    gl.disable(gl.DEPTH_TEST);

    this.preencher(programas.pedras, alvos.pedras, { fase }, { imagem: alvos.cena });
    this.borrar(alvos, alvos.brilhoCurto, 1.6);
    this.borrar(alvos, alvos.brilhoLongo, 6);
    this.preencher(
      programas.final,
      null,
      { segundos, fase, grade, cena },
      {
        pedras: alvos.pedras,
        brilhoCurto: alvos.brilhoCurto,
        brilhoLongo: alvos.brilhoLongo,
      },
    );
  }

  private borrar(alvos: Record<NomeAlvo, Alvo>, destino: Alvo, raio: number) {
    const { borrao } = this.programas;
    const horizontal = { raio, direcao: [1 / this.grade[0], 0] };
    const vertical = { raio, direcao: [0, 1 / this.grade[1]] };
    this.preencher(borrao, alvos.rascunho, horizontal, { imagem: alvos.pedras });
    this.preencher(borrao, destino, vertical, { imagem: alvos.rascunho });
  }

  private preencher(
    programa: WebGLProgram,
    destino: Alvo | null,
    valores: Record<string, number | number[]>,
    texturas: Record<string, Alvo> = {},
  ) {
    const { gl } = this;
    const { largura, altura } = destino ?? {
      largura: this.canvas.width,
      altura: this.canvas.height,
    };
    gl.bindFramebuffer(gl.FRAMEBUFFER, destino?.quadro ?? null);
    gl.viewport(0, 0, largura, altura);
    gl.useProgram(programa);
    this.definirValores(programa, valores);

    Object.entries(texturas).forEach(([nome, alvo], posicao) => {
      gl.activeTexture(gl.TEXTURE0 + posicao);
      gl.bindTexture(gl.TEXTURE_2D, alvo.textura);
      gl.uniform1i(gl.getUniformLocation(programa, nome), posicao);
    });
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }

  private definirValores(
    programa: WebGLProgram,
    valores: Record<string, number | number[]>,
  ) {
    const { gl } = this;
    for (const [nome, valor] of Object.entries(valores)) {
      const local = gl.getUniformLocation(programa, nome);
      if (typeof valor === "number") gl.uniform1f(local, valor);
      else gl.uniform2fv(local, valor);
    }
  }

  private desenharMalha(programa: WebGLProgram, malha: Malha, tamanhos: number[]) {
    const { gl } = this;
    const total = tamanhos.reduce((soma, tamanho) => soma + tamanho, 0);
    gl.useProgram(programa);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.vertices);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(malha.dados), gl.DYNAMIC_DRAW);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.indices);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint32Array(malha.indices), gl.DYNAMIC_DRAW);

    let inicio = 0;
    tamanhos.forEach((tamanho, local) => {
      gl.enableVertexAttribArray(local);
      gl.vertexAttribPointer(local, tamanho, gl.FLOAT, false, total * 4, inicio * 4);
      inicio += tamanho;
    });
    gl.drawElements(gl.TRIANGLES, malha.indices.length, gl.UNSIGNED_INT, 0);
    tamanhos.forEach((_, local) => gl.disableVertexAttribArray(local));
  }

  private criarPrograma(vertice: string, fragmento: string) {
    const { gl } = this;
    const programa = gl.createProgram();
    const partes = [
      { tipo: gl.VERTEX_SHADER, codigo: vertice },
      { tipo: gl.FRAGMENT_SHADER, codigo: fragmento },
    ];
    for (const { tipo, codigo } of partes) {
      const shader = gl.createShader(tipo)!;
      gl.shaderSource(shader, codigo);
      gl.compileShader(shader);
      if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
        throw new Error(gl.getShaderInfoLog(shader) ?? "Erro no shader");
      }
      gl.attachShader(programa, shader);
    }
    gl.linkProgram(programa);
    if (!gl.getProgramParameter(programa, gl.LINK_STATUS)) {
      throw new Error(gl.getProgramInfoLog(programa) ?? "Erro no programa");
    }
    return programa;
  }

  private criarAlvo(largura: number, altura: number, profundidade = false): Alvo {
    const { gl } = this;
    const textura = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, textura);
    gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA8, largura, altura);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);

    const quadro = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, quadro);
    gl.framebufferTexture2D(
      gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, textura, 0,
    );
    const memoria = profundidade ? gl.createRenderbuffer() : null;
    if (memoria) {
      gl.bindRenderbuffer(gl.RENDERBUFFER, memoria);
      gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT24, largura, altura);
      gl.framebufferRenderbuffer(
        gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, memoria,
      );
    }
    return { textura, quadro, memoria, largura, altura };
  }
}
