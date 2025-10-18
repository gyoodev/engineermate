
import { ImageResponse } from 'next/og'
import * as fs from 'fs';
import * as path from 'path';

// Image metadata
export const size = {
  width: 48,
  height: 48,
}
export const contentType = 'image/png'

// Image generation
export default async function Icon() {
  const imagePath = path.join(process.cwd(), 'public/images/logo.png');
  const image = fs.readFileSync(imagePath);

  return new ImageResponse(
    (
      <img
        width={size.width}
        height={size.height}
        src={image as any}
        alt="EngineerMate Logo"
      />
    ),
    {
      ...size,
    }
  )
}
