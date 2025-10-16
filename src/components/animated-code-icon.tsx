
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
          .left-bracket {
            animation: open-left 2.5s ease-in-out infinite;
          }
          .right-bracket {
            animation: open-right 2.5s ease-in-out infinite;
          }
          .slash {
            animation: blink 1.2s step-start infinite;
          }
          @keyframes open-left {
            0%, 100% { transform: translateX(0px); }
            50% { transform: translateX(-2px); }
          }
          @keyframes open-right {
            0%, 100% { transform: translateX(0px); }
            50% { transform: translateX(2px); }
          }
          @keyframes blink {
            50% { opacity: 0; }
          }
        `}
      </style>
      <path
        d="M9 3L4 8L9 13"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="left-bracket"
      />
      <path
        d="M15 3L20 8L15 13"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="right-bracket"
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
