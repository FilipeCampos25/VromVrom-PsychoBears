/** Etapa 05: distâncias em pixels lógicos, tempos em segundos, quadros base zero. */
export const combatConfig = Object.freeze({
  bulletDamage: 50, // HP removidos por impacto; projétil consumido uma única vez.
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
    // Additive normalized muzzle offsets (source pixels / shared canvas size).
    directionalOffsets: Object.freeze({
      neutral: Object.freeze({ x: 0, y: 0 }),
      up: Object.freeze({ x: 36 / 353, y: -2 / 165 }),
      down: Object.freeze({ x: -27 / 353, y: -2 / 165 }),
    }),
    offsetY: 76 / 165, // Y normalizado (0–1); centro do cano no sprite 165 px.
  }),
  shooting: Object.freeze({
    rampageInterval: 0.08, // Cadência no multiplicador 5×.
    interval: 0.12, // Segundos entre projéteis enquanto Espaço estiver pressionado.
  }),
  animation: Object.freeze({
    singleShotDuration: 0.12, // Segundos mínimos de exibição de um disparo rápido.
    alternateFrameDuration: 0.08, // Segundos por quadro contínuo, independente dos projéteis.
    idleFrame: 0, // Índice base zero: jester/{direction}/1.png, repouso.
    shotFrame: 1, // Índice base zero: jester/{direction}/2.png, disparo normal.
    alternateFrame: 2, // Índice base zero: jester/{direction}/3.png, clarão maior.
    reduceFlashes: false, // Booleano: mantém quadro normal durante disparo contínuo.
  }),
});
