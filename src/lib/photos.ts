import * as ImagePicker from 'expo-image-picker';
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import type { Photo } from './types';

const MAX_SIDE = 1400;

let counter = 0;
const newId = () => `${Date.now()}-${counter++}`;

/** Shrinks a photo so it uploads fast, and returns it as base64 JPEG. */
async function prepare(asset: ImagePicker.ImagePickerAsset): Promise<Photo> {
  const context = ImageManipulator.manipulate(asset.uri);
  if (asset.width >= asset.height && asset.width > MAX_SIDE) context.resize({ width: MAX_SIDE });
  else if (asset.height > asset.width && asset.height > MAX_SIDE) context.resize({ height: MAX_SIDE });
  const image = await context.renderAsync();
  const saved = await image.saveAsync({ base64: true, compress: 0.7, format: SaveFormat.JPEG });
  if (!saved.base64) throw new Error('Could not read the photo.');
  return { id: newId(), uri: saved.uri, base64: saved.base64 };
}

/** Opens the camera. Returns null if the user cancels. */
export async function takePhoto(): Promise<Photo | null> {
  const permission = await ImagePicker.requestCameraPermissionsAsync();
  if (!permission.granted) throw new Error('Camera access is off. You can turn it on in Settings.');
  const result = await ImagePicker.launchCameraAsync({ mediaTypes: ['images'], quality: 0.8 });
  if (result.canceled) return null;
  return prepare(result.assets[0]);
}

/** Opens the photo library and lets the user pick several photos. */
export async function pickPhotos(): Promise<Photo[]> {
  const result = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ['images'],
    allowsMultipleSelection: true,
    selectionLimit: 6,
    quality: 0.8,
  });
  if (result.canceled) return [];
  return Promise.all(result.assets.map(prepare));
}
