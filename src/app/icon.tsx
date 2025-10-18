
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
          background: 'hsl(212 18% 13%)', // dark sidebar background
          width: '100%',
          height: '100%',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          color: 'white',
          borderRadius: '8px'
        }}
      >
        <svg
          width="24"
          height="24"
          viewBox="0 0 64 64"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          <defs>
            <linearGradient id="lightning-gradient" x1="50%" y1="0%" x2="50%" y2="100%">
              <stop offset="0%" stopColor="#F97316" />
              <stop offset="100%" stopColor="#EA580C" />
            </linearGradient>
            <linearGradient id="cog-gradient" x1="50%" y1="0%" x2="50%" y2="100%">
              <stop offset="0%" stopColor="#DC2626" />
              <stop offset="100%" stopColor="#B91C1C" />
            </linearGradient>
          </defs>
          <path
            d="M62,35.15V28.85l-8.62-2.39a25.21,25.21,0,0,0-3-4.53l4.83-7.85-4.47-4.47-7.85,4.83a25.21,25.21,0,0,0-4.53-3L35.15,2H28.85l-2.39,8.62a25.21,25.21,0,0,0-4.53,3L14.08,8.79l-4.47,4.47,4.83,7.85a25.21,25.21,0,0,0-3,4.53L2,28.85v6.3l8.62,2.39a25.21,25.21,0,0,0,3,4.53l-4.83,7.85,4.47,4.47,7.85-4.83a25.21,25.21,0,0,0,4.53,3L28.85,62h6.3l2.39-8.62a25.21,25.21,0,0,0,4.53-3l7.85,4.83,4.47-4.47-4.83-7.85a25.21,25.21,0,0,0,3-4.53ZM45.41,41.41A10,10,0,1,1,41.41,18.59,10,10,0,0,1,45.41,41.41Z"
            fill="url(#cog-gradient)"
          />
          <path
            d="M48,15L32,33h12l-8,16L52,27H40L48,15z"
            fill="url(#lightning-gradient)"
          />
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
