import sharp from 'sharp';
import { existsSync } from 'fs';

// Block characters for pixel art
// Using half-block characters for 2x vertical resolution
const UPPER_HALF = '▀';
const LOWER_HALF = '▄';
const FULL_BLOCK = '█';

// Convert RGB to ANSI 256 color code
function rgbToAnsi256(r, g, b) {
  // Check for grayscale
  if (r === g && g === b) {
    if (r < 8) return 16;
    if (r > 248) return 231;
    return Math.round((r - 8) / 247 * 24) + 232;
  }

  // Color cube (6x6x6)
  const rIdx = Math.round(r / 255 * 5);
  const gIdx = Math.round(g / 255 * 5);
  const bIdx = Math.round(b / 255 * 5);
  return 16 + (36 * rIdx) + (6 * gIdx) + bIdx;
}

// ANSI escape codes for colors
function fgColor(code) {
  return `\x1b[38;5;${code}m`;
}

function bgColor(code) {
  return `\x1b[48;5;${code}m`;
}

function resetColor() {
  return '\x1b[0m';
}

// Render image as colored blocks
export async function renderImage(imagePath, maxWidth = 30, maxHeight = 15) {
  if (!imagePath || !existsSync(imagePath)) {
    return null;
  }

  try {
    // Load and resize image
    const image = sharp(imagePath);
    const metadata = await image.metadata();

    if (!metadata.width || !metadata.height) {
      return null;
    }

    // Calculate dimensions (height * 2 because we use half-blocks)
    let width = maxWidth;
    let height = maxHeight * 2; // Double for half-block rendering

    const aspectRatio = metadata.width / metadata.height;
    if (aspectRatio > maxWidth / (maxHeight * 2)) {
      height = Math.round(width / aspectRatio);
    } else {
      width = Math.round(height * aspectRatio);
    }

    // Ensure even height for half-block pairing
    height = Math.max(2, Math.floor(height / 2) * 2);
    width = Math.max(1, width);

    // Resize and get raw pixel data
    const { data, info } = await image
      .resize(width, height, { fit: 'fill' })
      .removeAlpha()
      .raw()
      .toBuffer({ resolveWithObject: true });

    // Build the pixel art string
    const lines = [];

    // Process two rows at a time using half-blocks
    for (let y = 0; y < height; y += 2) {
      let line = '';

      for (let x = 0; x < width; x++) {
        const topIdx = (y * width + x) * 3;
        const bottomIdx = ((y + 1) * width + x) * 3;

        const topR = data[topIdx];
        const topG = data[topIdx + 1];
        const topB = data[topIdx + 2];

        const bottomR = data[bottomIdx] ?? topR;
        const bottomG = data[bottomIdx + 1] ?? topG;
        const bottomB = data[bottomIdx + 2] ?? topB;

        const topColor = rgbToAnsi256(topR, topG, topB);
        const bottomColor = rgbToAnsi256(bottomR, bottomG, bottomB);

        // Use upper half block with top color as foreground, bottom as background
        line += fgColor(topColor) + bgColor(bottomColor) + UPPER_HALF;
      }

      line += resetColor();
      lines.push(line);
    }

    return {
      lines,
      width,
      height: lines.length
    };
  } catch (err) {
    // Silently fail for unsupported formats
    return null;
  }
}

// Check if attachment is an image
export function isImageAttachment(mimeType) {
  if (!mimeType) return false;
  return mimeType.startsWith('image/') &&
         !mimeType.includes('gif'); // Skip GIFs for now
}

// Simple sync check for image type by extension
export function isImagePath(path) {
  if (!path) return false;
  const ext = path.toLowerCase().split('.').pop();
  return ['jpg', 'jpeg', 'png', 'webp', 'heic', 'heif', 'tiff', 'bmp'].includes(ext);
}
