/** Etapa 05: distâncias em pixels lógicos, tempos em segundos, quadros base zero. */
export const combatConfig = Object.freeze({
  bullet: Object.freeze({
    speed: 3600, // Velocidade horizontal, em px/s; independente da estrada.
    length: 12, // Comprimento total, em px lógicos.
    thickness: 3, // Espessura, em px lógicos (3 ou 4).
    colors: Object.freeze({
      tail: "#EBA528", // Cor hexadecimal da traseira.
      center: "#FFDA43", // Cor hexadecimal do centro.
      tip: "#FFF4A1", // Cor hexadecimal da ponta direita.
    }),
    maxLifetime: 1, // Tempo máximo de existência, em segundos.
  }),
  spawn: Object.freeze({
    offsetX: 245 / 353, // X normalizado (0–1); extremidade do cano no sprite 353 px.
    offsetY: 76 / 165, // Y normalizado (0–1); centro do cano no sprite 165 px.
  }),
  shooting: Object.freeze({
    interval: 0.12, // Segundos entre projéteis enquanto Espaço estiver pressionado.
  }),
  animation: Object.freeze({
    singleShotDuration: 0.12, // Segundos mínimos de exibição de um disparo rápido.
    alternateFrameDuration: 0.08, // Segundos por quadro contínuo, independente dos projéteis.
    idleFrame: 0, // Índice base zero: jester/1.png, repouso.
    shotFrame: 1, // Índice base zero: jester/2.png, disparo normal.
    alternateFrame: 2, // Índice base zero: jester/3.png, clarão maior.
    reduceFlashes: false, // Booleano: mantém quadro normal durante disparo contínuo.
  }),
});
