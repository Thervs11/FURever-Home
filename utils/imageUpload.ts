import { Image } from 'react-native';
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import { supabase } from './supabase';

const BASE64_ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
const MAX_UPLOAD_BYTES = 5 * 1024 * 1024;

function decodeBase64(value: string): ArrayBuffer {
  const bytes: number[] = [];
  let buffer = 0;
  let bits = 0;

  for (const character of value) {
    if (character === '=') break;
    const digit = BASE64_ALPHABET.indexOf(character);
    if (digit < 0) continue;
    buffer = (buffer << 6) | digit;
    bits += 6;
    if (bits >= 8) {
      bits -= 8;
      bytes.push((buffer >> bits) & 0xff);
      buffer &= (1 << bits) - 1;
    }
  }

  return Uint8Array.from(bytes).buffer;
}

function getImageDimensions(uri: string): Promise<{ width: number; height: number }> {
  return new Promise((resolve, reject) => {
    Image.getSize(uri, (width, height) => resolve({ width, height }), reject);
  });
}

/** Resize and compress a cropped local image, then upload its JPEG bytes. */
export async function uploadOptimizedPetImage({
  uri,
  width,
  height,
  objectPath,
}: {
  uri: string;
  width?: number;
  height?: number;
  objectPath: string;
}): Promise<{ path: string; publicUrl: string }> {
  const dimensions = width && height ? { width, height } : await getImageDimensions(uri);
  const maxEdges = [1600, 1280, 1024];
  const compressionLevels = [0.78, 0.68, 0.58];
  let imageBytes: ArrayBuffer | null = null;

  for (let attempt = 0; attempt < maxEdges.length; attempt += 1) {
    const edge = maxEdges[attempt];
    const longestEdge = Math.max(dimensions.width, dimensions.height);
    const manipulator = ImageManipulator.manipulate(uri);
    if (longestEdge > edge) {
      const scale = edge / longestEdge;
      manipulator.resize({
        width: Math.max(1, Math.round(dimensions.width * scale)),
        height: Math.max(1, Math.round(dimensions.height * scale)),
      });
    }

    const rendered = await manipulator.renderAsync();
    const result = await rendered.saveAsync({
      format: SaveFormat.JPEG,
      compress: compressionLevels[attempt],
      base64: true,
    });
    if (!result.base64) throw new Error('Could not encode the prepared photo.');
    imageBytes = decodeBase64(result.base64);
    if (imageBytes.byteLength <= MAX_UPLOAD_BYTES) break;
    imageBytes = null;
  }

  if (!imageBytes) throw new Error('The compressed photo is larger than 5 MB. Choose a smaller image.');

  const { data, error } = await supabase.storage
    .from('pet-images')
    .upload(objectPath, imageBytes, {
      cacheControl: '3600',
      contentType: 'image/jpeg',
      upsert: false,
    });
  if (error) throw error;

  const { data: publicData } = supabase.storage.from('pet-images').getPublicUrl(data.path);
  return { path: data.path, publicUrl: publicData.publicUrl };
}

export function createPetImageFilename(): string {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 12)}.jpg`;
}
