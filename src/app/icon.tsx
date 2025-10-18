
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
            d="M44.97,18.21C42.27,15.2,38.5,13,34,13c-6.62,0-12,5.38-12,12v14c0,6.62,5.38,12,12,12c4.5,0,8.27-2.2,10.97-5.21 c-1.5,1.1-3.2,1.7-5,1.7c-4.41,0-8-3.59-8-8v-5h14v-5H28v-5c0-4.41,3.59-8,8-8c1.8,0,3.5,0.6,5,1.7C44.97,18.21,44.97,18.21,44.97,18.21z M34,5.01c-1.65,0-3,1.35-3,3v3h6v-3C37,6.36,35.65,5.01,34,5.01z M46,8.81c-1.65,0-3,1.35-3,3v3h6v-3C49,10.16,47.65,8.81,46,8.81z M22,8.81c-1.65,0-3,1.35-3,3v3h6v-3C25,10.16,23.65,8.81,22,8.81z M13,18.81c-1.65,0-3,1.35-3,3v3h6v-3C16,20.16,14.65,18.81,13,18.81z M13,30.81c-1.65,0-3,1.35-3,3v3h6v-3C16,32.16,14.65,30.81,13,30.81z M22,42.81c-1.65,0-3,1.35-3,3v3h6v-3C25,44.16,23.65,42.81,22,42.81z M34,50.01c-1.65,0-3,1.35-3,3v3h6v-3C37,51.36,35.65,50.01,34,50.01z"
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
