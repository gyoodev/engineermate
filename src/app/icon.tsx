
import { ImageResponse } from 'next/og'

// Image metadata
export const size = {
  width: 32,
  height: 32,
}
export const contentType = 'image/png'

// Image generation
export default function Icon() {
  return new ImageResponse(
    (
      // ImageResponse JSX element
      <div
        style={{
          fontSize: 24,
          background: 'transparent',
          width: '100%',
          height: '100%',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          color: 'white',
        }}
      >
        <svg
          width="32"
          height="32"
          viewBox="0 0 24 24"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          <path
            d="M19.49 17.07L15.07 11.65L16.5 10.22L19.95 13.67L20.49 13.12C21.46 11.63 22 9.9 22 8.02C22 3.58 17.52 0 12 0C6.48 0 2 3.58 2 8.02C2 9.9 2.54 11.63 3.51 13.12L4.05 13.67L7.5 10.22L8.93 11.65L4.51 17.07C5.53 18.59 7.08 19.82 8.93 20.55L10.36 19.12L12 17.48L13.64 19.12L15.07 20.55C16.92 19.82 18.47 18.59 19.49 17.07Z"
            fill="#333"
          />
          <path d="M11 10.5H13L12 14.5L14 12.5H11L12 8.5L10 10.5H13" fill="#FF9800" />
        </svg>
      </div>
    ),
    // ImageResponse options
    {
      // For convenience, we can re-use the exported icons size metadata
      // config to also set the ImageResponse's width and height.
      ...size,
    }
  )
}
