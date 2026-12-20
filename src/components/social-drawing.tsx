export function SocialDrawing({profile=false}:{profile?:boolean}) {
  return <svg className="social-drawing" viewBox="0 0 430 260" aria-hidden="true" fill="none" strokeLinejoin="round">
    <defs>
      <linearGradient id="plate" x2="1" y2="1">
        <stop stopColor="#38546a"/><stop offset="1" stopColor="#101b28"/>
      </linearGradient>
      <linearGradient id="signal" x2=".6" y2="1">
        <stop stopColor="#ffba72"/><stop offset="1" stopColor="#ff6926"/>
      </linearGradient>
    </defs>
    <g stroke="#86bada" strokeOpacity=".42">
      <path d="M5 164 242 28 424 132 200 258Z M13 197 327 16 M111 251 421 72 M21 68 330 246 M126 10 425 182" strokeDasharray="4 5"/>
      <path d="M0 130h45l78 45h63m244-65h-54l-71-41h-50M56 222h60l82-47M421 210h-70l-50-29"/>
      {[45,376,116,351].map((x,i)=><circle key={x} cx={x} cy={[130,110,222,210][i]} r="4" fill="#ff984b" stroke="#ff984b"/>)}
    </g>
    <g transform="translate(82 99) skewY(-20)" stroke="#97bfdc">
      <rect x="-7" y="-6" width="202" height="120" rx="17" fill="#101d2c"/>
      <rect width="202" height="120" rx="17" fill="url(#plate)"/>
      {profile ? <>
        <circle cx="54" cy="48" r="18" fill="#bdd8ea"/>
        <path d="M23 94a31 24 0 0 1 62 0Z" fill="#bdd8ea"/>
        <path d="M108 41h66m-66 20h50m-50 20h35" strokeWidth="7" strokeLinecap="round"/>
      </> : <>
        <path d="M23 120v27l35-27" fill="#203549"/>
        <path d="M29 34h135M29 58h93M29 82h58" strokeWidth="8" strokeLinecap="round"/>
      </>}
    </g>
    <g className="signal-float">
      <g transform="translate(219 100) skewY(16)" stroke="#ffd19e">
        <path d="M0 15Q0 0 15 0H120Q135 0 135 15V75Q135 90 120 90H109V114L79 90H15Q0 90 0 75Z" transform="translate(-7 5)" fill="#a5431d" stroke="#ff8035"/>
        <path d="M0 15Q0 0 15 0H120Q135 0 135 15V75Q135 90 120 90H109V114L79 90H15Q0 90 0 75Z" fill="url(#signal)"/>
        {profile ? <path d="m44 45 16 15 32-32" stroke="#402312" strokeWidth="9" strokeLinecap="round"/> :
          [37,67,97].map(x=><circle key={x} cx={x} cy="45" r="8" fill="#482515" stroke="none"/>)}
      </g>
    </g>
  </svg>
}
