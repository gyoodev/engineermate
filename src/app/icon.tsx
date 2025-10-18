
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
            d="M57.5,35.1c0,1.3-0.1,2.6-0.3,3.9l-8.6-2.8c-0.3-1.2-0.8-2.4-1.3-3.5l5.2-8.3-4.5-4.5-8.3,5.2c-1.1-0.5-2.3-1-3.5-1.3l-2.8-8.6C33.1,6.6,32.1,6.5,31,6.5s-2.1,0.1-3.1,0.3L25.1,15c-1.2,0.3-2.4,0.8-3.5,1.3l-8.3-5.2-4.5,4.5l5.2,8.3c-0.5,1.1-1,2.3-1.3,3.5l-8.6,2.8C4,36.4,4,37.7,4,39c0,1.3,0.1,2.6,0.3,3.9l8.6-2.8c0.3-1.2,0.8-2.4,1.3-3.5l-5.2-8.3,4.5-4.5,8.3,5.2c1.1-0.5,2.3-1,3.5-1.3l2.8-8.6c1-0.2,2.1-0.3,3.1-0.3s2.1,0.1,3.1,0.3l2.8,8.6c1.2,0.3,2.4,0.8,3.5,1.3l8.3-5.2,4.5,4.5-5.2,8.3c0.5,1.1,1,2.3,1.3,3.5l8.6,2.8C57.4,36.4,57.5,37.7,57.5,39s-0.1,2.6-0.3,3.9l-8.6-2.8c-0.3-1.2-0.8-2.4-1.3-3.5l5.2-8.3-4.5-4.5-8.3,5.2c-1.1-0.5-2.3-1-3.5-1.3l-2.8-8.6c-1-0.2-2.1-0.3-3.1-0.3s-2.1,0.1-3.1,0.3L25.1,24c-1.2,0.3-2.4,0.8-3.5,1.3l-8.3-5.2-4.5,4.5,5.2,8.3c-0.5,1.1-1,2.3-1.3,3.5l-8.6,2.8c-0.2-1.3-0.3-2.6-0.3-3.9s0.1-2.6,0.3-3.9l8.6,2.8c0.3,1.2,0.8,2.4,1.3,3.5l-5.2,8.3,4.5,4.5,8.3-5.2c1.1,0.5,2.3,1,3.5,1.3l2.8,8.6c1,0.2,2.1,0.3,3.1,0.3s2.1-0.1,3.1-0.3l2.8-8.6c1.2-0.3,2.4-0.8,3.5-1.3l8.3,5.2,4.5-4.5-5.2-8.3c0.5-1.1,1-2.3,1.3,3.5l8.6,2.8C57.4,41.6,57.5,40.3,57.5,39C57.5,37.7,57.4,36.4,57.5,35.1z M45,39c0,7.2-5.8,13-13,13s-13-5.8-13-13s5.8-13,13-13S45,31.8,45,39z"
            fill="url(#cog-gradient)"
          />
          <path
            d="M39.5,31.2l-9.8,11.3h7.3l-5.2,9.4l9.8-11.3h-7.3L39.5,31.2z"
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
