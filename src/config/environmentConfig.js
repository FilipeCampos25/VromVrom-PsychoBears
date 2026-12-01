/** Logical pixels/second. Assets keep their original proportions and orientation. */
export const environmentConfig = Object.freeze({
  assets: Object.freeze([
    { id: "buildings", src: "./assets/sprites/environment/buildings.png" },
    { id: "road", src: "./assets/sprites/environment/road.png" },
    { id: "snow", src: "./assets/sprites/environment/snow.png" },
  ].map(Object.freeze)),
  speedMultiplier: 1,
  snowEnabled: true,
  entityOrder: 40,
  // Current road.png is 1672x941: curb ends near source Y=444, scaled to ~510.
  roadBounds: Object.freeze({ left: 0, right: 1920, top: 510, bottom: 1080 }),
  layers: Object.freeze([
    { id: "buildings", assetId: "buildings", speedX: -45, order: 10 },
    { id: "snow-far", assetId: "snow", speedX: -90, speedY: 45,
      scale: 0.5, opacity: 0.35, offsetX: 173, offsetY: 97, repeatY: true, weather: true, order: 20 },
    { id: "road", assetId: "road", speedX: -300, scale: 1920 / 1672, order: 30 },
    { id: "snow-near", assetId: "snow", speedX: -360, speedY: 90,
      scale: 1, opacity: 0.65, offsetX: 619, offsetY: 311, repeatY: true, weather: true, order: 50 },
  ].map(Object.freeze)),
});
