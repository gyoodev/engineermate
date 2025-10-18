
import { ImageResponse } from 'next/og'

// Image metadata
export const size = {
  width: 48,
  height: 48,
}
export const contentType = 'image/png'

// Image generation
export default async function Icon() {
  const image = await fetch(new URL('../../public/images/logo.png', import.meta.url)).then((res) =>
    res.arrayBuffer()
  );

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
