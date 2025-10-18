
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
            <linearGradient id="cog-gradient" x1="50%" y1="0%" x2="50%" y2="100%">
              <stop offset="0%" stopColor="#DC2626" />
              <stop offset="100%" stopColor="#B91C1C" />
            </linearGradient>
            <linearGradient id="lightning-gradient" x1="50%" y1="0%" x2="50%" y2="100%">
              <stop offset="0%" stopColor="#F97316" />
              <stop offset="100%" stopColor="#EA580C" />
            </linearGradient>
          </defs>
          <path
            d="M62.3,37.1l-9.1-2.9c-0.3-1.2-0.8-2.4-1.4-3.5l5.1-8.2l-5-5l-8.2,5.1c-1.1-0.6-2.3-1.1-3.5-1.4L37.1,2.1h-10l-2.9,9.1
            c-1.2,0.3-2.4,0.8-3.5,1.4l-8.2-5.1l-5,5l5.1,8.2c-0.6,1.1-1.1,2.3-1.4,3.5L2,27.1v10l9.1,2.9c0.3,1.2,0.8,2.4,1.4,3.5l-5.1,8.2
            l5,5l8.2-5.1c1.1,0.6,2.3,1.1,3.5,1.4l2.9,9.1h10l2.9-9.1c1.2-0.3,2.4-0.8,3.5-1.4l8.2,5.1l5-5l-5.1-8.2
            c0.6-1.1,1.1-2.3,1.4-3.5L62.3,37.1z M32.2,46.1c-7.7,0-14-6.3-14-14s6.3-14,14-14s14,6.3,14,14S39.9,46.1,32.2,46.1z"
            fill="url(#cog-gradient)"
          />
          <path
            d="M41,23.5l-9.5,11h7l-5,9l9.5-11h-7L41,23.5z"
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
