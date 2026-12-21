const CABECALHO = `#version 300 es
precision highp float;
const float VOLTA = 6.2831853;
`;

// A cena vai de 0 a 1 na largura e de 0 a 1.0889 na altura.
const PROJETAR = `
vec4 projetar(vec3 ponto) {
  return vec4(ponto.x * 2.0 - 1.0, ponto.y / 1.0889 * 2.0 - 1.0, -ponto.z * 0.5, 1.0);
}
`;

export const VERTICE_TELA = `${CABECALHO}
out vec2 uv;
void main() {
  uv = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2);
  gl_Position = vec4(uv * 2.0 - 1.0, 0.0, 1.0);
}`;

export const VERTICE_SOLIDO = `${CABECALHO}${PROJETAR}
layout(location = 0) in vec3 posicao;
layout(location = 1) in vec3 corDoVertice;
out vec3 corInterpolada;
void main() {
  corInterpolada = corDoVertice;
  gl_Position = projetar(posicao);
}`;

export const FRAGMENTO_SOLIDO = `${CABECALHO}
in vec3 corInterpolada;
out vec4 cor;
void main() {
  cor = vec4(corInterpolada, 1.0);
}`;

export const VERTICE_PETALA = `${CABECALHO}${PROJETAR}
layout(location = 0) in vec3 posicao;
layout(location = 1) in vec3 superficie;
layout(location = 2) in vec3 estado;
out vec3 ponto;
out vec3 medidas;
out vec3 situacao;
void main() {
  ponto = posicao;
  medidas = superficie;
  situacao = estado;
  gl_Position = projetar(posicao);
}`;

export const FRAGMENTO_PETALA = `${CABECALHO}
in vec3 ponto;
in vec3 medidas;
in vec3 situacao;
uniform float fase;
out vec4 cor;

const vec3 ROSA = vec3(0.88, 0.19, 0.44);
const vec3 VINHO = vec3(0.49, 0.08, 0.25);
const vec3 LILAS = vec3(0.73, 0.37, 0.88);
const vec3 BRANCO = vec3(1.0, 0.95, 0.96);
const vec3 CREME = vec3(1.0, 0.95, 0.82);
const vec3 LUZ = vec3(-0.398, 0.597, 0.697);

void main() {
  float s = medidas.x, v = medidas.y, meiaLargura = medidas.z;
  float indice = situacao.x, crescimento = situacao.y, abertura = situacao.z;
  vec3 normal = normalize(cross(dFdx(ponto), dFdy(ponto)) + 1e-12);
  float luz = 0.45 + 0.55 * abs(dot(normal, LUZ));

  float miolo = exp(-pow((abs(v) - 0.42) / 0.3, 2.0)) * smoothstep(0.2, 0.55, s);
  vec3 tinta = mix(ROSA, VINHO, 0.75 * miolo);
  float reflexo = 0.5 + 0.5 * sin(5.0 * s + 3.0 * v + 1.7 * indice + fase);
  tinta = mix(tinta, LILAS, 0.55 * pow(reflexo, 3.0));

  float veias = pow(0.5 + 0.5 * cos(28.27 * v), 8.0) * smoothstep(0.1, 0.4, s);
  float nervura = exp(-pow(v / 0.06, 2.0)) * (1.0 - smoothstep(0.4, 0.98, s));
  tinta = mix(tinta, BRANCO, 0.16 * veias + 0.4 * nervura) * luz;

  float garganta = 1.0 - smoothstep(0.12, 0.42, s + 0.12 * abs(v));
  tinta = mix(tinta, CREME, (0.35 + 0.6 * abertura) * garganta);
  bool borda = meiaLargura * (1.0 - abs(v)) < 0.0062 || s > 0.985;
  if (borda) tinta = BRANCO;
  cor = vec4(tinta + BRANCO * 0.9 * (1.0 - crescimento), 1.0);
}`;

export const FRAGMENTO_FUMACA = `${CABECALHO}
in vec2 uv;
uniform float segundos;
uniform float fase;
out vec4 cor;

const vec3 FUMACA = vec3(0.48, 0.20, 0.28);
const vec3 FUMACA_CLARA = vec3(0.88, 0.63, 0.71);

void main() {
  float x = uv.x, y = uv.y * 1.0889;
  float seno = sin(fase), cosseno = cos(fase);
  float dobraX = sin(9.0 * y + 1.5 * cosseno) + 0.6 * sin(19.0 * x + 8.0 * y + seno);
  float dobraY = sin(9.0 * x - 1.2 * seno) + 0.6 * sin(17.0 * y - 9.0 * x + cosseno);
  float onda = 0.5 + 0.5 * cos(VOLTA * (2.6 * x + 0.35 * dobraX + 0.18 * dobraY) - fase);
  float fios = 0.5 + 0.5 * cos(VOLTA * (3.4 * x + 0.5 * y + 0.4 * dobraY) + fase);
  float mancha = 0.5 + 0.5 * sin(4.3 * x + 2.2 * dobraY + 5.0 * y + 0.8 * seno);

  float veu = smoothstep(0.5, 0.95, onda) * smoothstep(0.3, 0.85, mancha);
  float contorno = exp(-pow((onda - 0.55) / 0.07, 2.0)) * mancha;
  float fiapo = pow(fios, 26.0) * smoothstep(0.2, 0.7, mancha);
  float chegada = smoothstep(0.0, 1.4, segundos - 1.4 - 1.4 * y);
  float margem = smoothstep(0.0, 0.1, y) * smoothstep(0.0, 0.1, x) * (1.0 - smoothstep(0.9, 1.0, x));
  margem *= 1.0 - smoothstep(1.0, 1.0889, y);

  vec3 tinta = FUMACA * (0.55 * veu + 0.03);
  tinta += FUMACA_CLARA * (0.26 * contorno + 0.24 * fiapo);
  cor = vec4(tinta * chegada * margem, 1.0);
}`;

// Reduz a cena a uma cor por pedrinha e faz cada uma cintilar no seu ritmo.
export const FRAGMENTO_PEDRAS = `${CABECALHO}
in vec2 uv;
uniform sampler2D imagem;
uniform float fase;
out vec4 cor;
void main() {
  vec2 pedra = floor(gl_FragCoord.xy);
  float sorte = fract(sin(dot(pedra, vec2(12.9898, 78.233))) * 43758.5453) * VOLTA;
  float cintilar = 0.88 + 0.12 * sin(sorte + 3.0 * fase);
  float faisca = pow(max(0.0, sin(sorte * 7.0 + 2.0 * fase)), 60.0);
  cor = vec4(texture(imagem, uv).rgb * (cintilar + 0.9 * faisca), 1.0);
}`;

export const FRAGMENTO_BORRAO = `${CABECALHO}
in vec2 uv;
uniform sampler2D imagem;
uniform vec2 direcao;
uniform float raio;
out vec4 cor;
void main() {
  vec3 soma = vec3(0.0);
  float pesos = 0.0;
  for (int i = -16; i <= 16; i++) {
    float distancia = float(i);
    float peso = exp(-0.5 * distancia * distancia / (raio * raio));
    soma += texture(imagem, uv + direcao * distancia).rgb * peso;
    pesos += peso;
  }
  cor = vec4(soma / pesos, 1.0);
}`;

export const FRAGMENTO_FINAL = `${CABECALHO}
in vec2 uv;
uniform sampler2D pedras;
uniform sampler2D brilhoCurto;
uniform sampler2D brilhoLongo;
uniform vec2 grade;
uniform float fase;
uniform float segundos;
out vec4 cor;

vec3 sortear(float n) {
  return fract(sin(vec3(n, n + 7.3, n + 19.7) * 12.9898) * 43758.5453);
}

float desenharEstrelas(vec2 ponto) {
  float total = 0.0;
  for (float i = 1.0; i <= 46.0; i++) {
    vec3 sorte = sortear(i);
    vec2 distancia = abs(ponto - sorte.xy * vec2(0.94, 0.98) - 0.03);
    float alcance = 0.008 + 0.012 * fract(sorte.z * 9.0);
    float pisca = pow(max(0.0, sin(2.0 * fase + sorte.z * VOLTA)), 4.0);
    float horizontal = step(distancia.y, 0.0009) * max(0.0, 1.0 - distancia.x / alcance);
    float vertical = step(distancia.x, 0.0009) * max(0.0, 1.0 - distancia.y / alcance);
    total += pisca * pow(max(horizontal, vertical), 2.0);
  }
  return total * smoothstep(3.5, 5.0, segundos);
}

void main() {
  vec2 dentro = abs(fract(uv * grade) * 2.0 - 1.0);
  float relevo = (1.0 - smoothstep(0.6, 1.02, dentro.x)) * (1.0 - smoothstep(0.35, 0.98, dentro.y));
  vec3 luz = texelFetch(pedras, ivec2(uv * grade), 0).rgb * (0.1 + 1.2 * relevo);
  luz += texture(brilhoCurto, uv).rgb * 0.32 + texture(brilhoLongo, uv).rgb * 0.26;
  luz += desenharEstrelas(vec2(uv.x, uv.y * 1.0889));
  cor = vec4(max(luz, vec3(0.024, 0.012, 0.02)), 1.0);
}`;
