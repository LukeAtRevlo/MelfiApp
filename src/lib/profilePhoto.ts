import { ImageManipulator, SaveFormat } from "expo-image-manipulator";
import { launchImageLibraryAsync } from "expo-image-picker";

/** Big enough for a crisp round photo on any screen, small enough to upload quickly */
const SIZE = 512;

/**
 * Lets the therapist choose a photo from their library and crop it square, then shrinks and re-saves it
 * as a fresh JPEG. Re-saving also drops the hidden details phones keep in photos (such as where it was
 * taken), which matters because clients will see it. Resolves the new file's address, or null if they
 * cancel. The library picker itself needs no permission on current phones.
 */
export async function pickProfilePhoto(): Promise<string | null> {
  const picked = await launchImageLibraryAsync({
    mediaTypes: "images",
    allowsEditing: true,
    aspect: [1, 1],
    quality: 1,
  });
  if (picked.canceled || !picked.assets[0]) return null;

  const image = await ImageManipulator.manipulate(picked.assets[0].uri).resize({ width: SIZE }).renderAsync();
  const saved = await image.saveAsync({ format: SaveFormat.JPEG, compress: 0.8 });
  return saved.uri;
}
