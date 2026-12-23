import { shareImage, shareImageSize } from "@/features/reader/shareImage";

export const alt = "The Window at 03:17";
export const size = shareImageSize;
export const contentType = "image/png";

export default function Image() {
  return shareImage(null);
}
