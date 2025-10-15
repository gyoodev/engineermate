
'use client'

export function AnimatedCodeIcon() {
  return (
    <svg
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className="inline-block"
    >
      <style>
        {`
          .bracket {
            animation: pulse 2s ease-in-out infinite;
          }
          .slash {
            animation: slide 2s ease-in-out infinite;
          }
          @keyframes pulse {
            0%, 100% { transform: scale(1); }
            50% { transform: scale(1.2); }
          }
          @keyframes slide {
            0%, 100% { transform: translateX(-2px); }
            50% { transform: translateX(2px); }
          }
        `}
      </style>
      <path
        d="M9 3L4 8L9 13"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="bracket"
      />
      <path
        d="M15 3L20 8L15 13"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="bracket"
      />
       <path
        d="M12 19L12 17"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="slash"
      />
    </svg>
  );
}
