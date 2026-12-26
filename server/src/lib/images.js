import sharp from "sharp";

const MAX_PIXELS = 50_000_000;

// Uploads can lie about their type, so allow only formats that are safe to open
sharp.block({ operation: ["VipsForeignLoad"] });
sharp.unblock({
  operation: [
    "VipsForeignLoadJpeg",
    "VipsForeignLoadPng",
    "VipsForeignLoadWebp",
    "VipsForeignLoadNsgif",
    "VipsForeignLoadHeif",
  ],
});
sharp.concurrency(1);

// Turns an image into a small WebP. Throws if it is broken or not an image.
export const resizeImage = (image, side, options) =>
  sharp(image, { limitInputPixels: MAX_PIXELS })
    .autoOrient()
    .resize(side, side, options)
    .webp({ quality: 75 })
    .timeout({ seconds: 20 })
    .toBuffer();
