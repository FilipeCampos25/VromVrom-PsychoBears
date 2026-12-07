/** Logical pixels/second. Assets keep their original proportions and orientation. */
export const environmentConfig = Object.freeze({
  assets: Object.freeze([
    { id: "buildings", src: "./assets/sprites/environment/buildings.png" },
    { id: "road", src: "./assets/sprites/environment/road/1.png" },
    { id: "road-trees", src: "./assets/sprites/environment/road/2.png" },
    { id: "road-lamp-off", src: "./assets/sprites/environment/road/3.png" },
    { id: "snow", src: "./assets/sprites/environment/snow.png" },
  ].map(Object.freeze)),
  speedMultiplier: 1,
  roadVariants: Object.freeze({
    enabled: true,
    preventImmediateRepeat: true,
    weights: Object.freeze({ standard: 0.70, trees: 0.15, lampOff: 0.15 }),
    assetIds: Object.freeze({ standard: "road", trees: "road-trees", lampOff: "road-lamp-off" }),
  }),
  snowEnabled: true,
  entityOrder: 40,
  // Curb ends at ~510 logical px. The upper limit applies to the hitbox (source
  // Y=83); tires start near Y=108, ~24.48 px lower at the unchanged player scale.
  // At top=486 tires remain on asphalt; upper body/rider may overlap the curb.
  roadBounds: Object.freeze({ left: 0, right: 1920, top: 486, bottom: 1080 }),
  layers: Object.freeze([
    { id: "buildings", assetId: "buildings", speedX: -90, order: 10 },
    { id: "snow-far", assetId: "snow", speedX: -150, speedY: 45,
      scale: 0.5, opacity: 0.35, offsetX: 173, offsetY: 97, repeatY: true, weather: true, order: 20 },
    { id: "road", assetId: "road", speedX: -750, scale: 1920 / 1672, order: 30 },
    { id: "snow-near", assetId: "snow", speedX: -800, speedY: 90,
      scale: 1, opacity: 0.65, offsetX: 619, offsetY: 311, repeatY: true, weather: true, order: 50 },
  ].map(Object.freeze)),
});
