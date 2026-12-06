/** Image cache shared by URL, with identifiers and in-flight request deduplication. */
export class AssetManager {
  constructor({ createImage = () => new Image(), baseURL = document.baseURI } = {}) {
    this.createImage = createImage;
    this.baseURL = baseURL;
    this.prepared = new Map();
    this.images = new Map();
    this.requests = new Map();
    this.identifiers = new Map();
  }

  get count() { return this.images.size; }

  loadImage(id, source) {
    if (typeof id !== "string" || !id || typeof source !== "string" || !source) {
      return Promise.reject(new Error("An image requires a nonempty id and source."));
    }
    let url;
    try {
      url = new URL(source, this.baseURL);
      if (!/\.(png|webp)$/i.test(url.pathname)) throw new Error(`Unsupported image format: ${source}`);
    } catch (error) { return Promise.reject(error); }
    const key = url.href;
    if (this.identifiers.has(id) && this.identifiers.get(id) !== key) {
      return Promise.reject(new Error(`Image id already assigned: ${id}`));
    }
    this.identifiers.set(id, key);
    if (!this.requests.has(key)) {
      const request = new Promise((resolve, reject) => {
        const image = this.createImage();
        image.onload = () => {
          image.onload = image.onerror = null;
          this.images.set(key, image);
          resolve(image);
        };
        image.onerror = () => {
          image.onload = image.onerror = null;
          reject(new Error(`Failed to load image '${id}': ${source}`));
        };
        image.src = key;
      }).catch((error) => {
        this.requests.delete(key);
        for (const [alias, value] of this.identifiers) {
          if (value === key) this.identifiers.delete(alias);
        }
        throw error;
      });
      this.requests.set(key, request);
    }
    return this.requests.get(key);
  }

  getImage(id) {
    const image = this.prepared.get(id) ?? this.images.get(this.identifiers.get(id));
    if (!image) throw new Error(`Image is not loaded: ${id}`);
    return image;
  }

  // Accepts JSON-compatible entries; a future manifest loader can feed this method.
  loadAll(entries) {
    return Promise.all(entries.map(async ({ id, src, canvas }) => {
      const image = await this.loadImage(id, src);
      if (!canvas) return image;
      if (image.naturalWidth !== canvas.sourceWidth || image.naturalHeight !== canvas.sourceHeight) {
        throw new Error(`Unexpected cropped sprite dimensions: ${src}`);
      }
      // Prepare once before gameplay; preserve source pixels and transparent margins.
      const surface = document.createElement("canvas");
      surface.width = canvas.width; surface.height = canvas.height;
      surface.getContext("2d").drawImage(image, canvas.x, canvas.y);
      this.prepared.set(id, surface);
      return surface;
    }));
  }
}
