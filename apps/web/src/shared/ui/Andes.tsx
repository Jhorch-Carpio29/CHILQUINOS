/** Paisaje andino dibujado para Chaski. Se usa mientras no haya fotos propias del distrito. */
export function Andes({ className = "" }: { className?: string }) {
  const houses = [
    { x: 180, y: 505, s: 1 }, { x: 245, y: 520, s: 0.8 }, { x: 130, y: 528, s: 0.7 },
    { x: 1130, y: 490, s: 0.9 }, { x: 1195, y: 508, s: 0.75 },
  ];
  return (
    <svg viewBox="0 0 1440 620" preserveAspectRatio="xMidYMax slice" aria-hidden="true" className={className}>
      <defs>
        <linearGradient id="andes-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#1e1b4b" />
          <stop offset="0.45" stopColor="#7c2d6b" />
          <stop offset="0.72" stopColor="#ea580c" />
          <stop offset="1" stopColor="#fbbf24" />
        </linearGradient>
        <radialGradient id="andes-sun">
          <stop offset="0" stopColor="#fff7d6" />
          <stop offset="0.35" stopColor="#fde047" />
          <stop offset="1" stopColor="#fde047" stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect width="1440" height="620" fill="url(#andes-sky)" />
      <circle cx="1040" cy="300" r="190" fill="url(#andes-sun)" />
      <g fill="#fff" opacity="0.7">
        {[[90, 60], [260, 120], [420, 50], [600, 95], [760, 40], [920, 110], [1230, 70], [1370, 140], [180, 190]].map(([x, y]) => (
          <circle key={`${x}-${y}`} cx={x} cy={y} r="1.8" />
        ))}
      </g>
      <path fill="#5b2a63" d="M0 420 150 260l95 90 150-190 140 170 105-80 160 165 130-120 120 100 175-200 130 160 85-70v335H0z" />
      <path fill="#fef3c7" opacity="0.8" d="m395 160-52 66 28-8 18 20 22-18 33 14zM1215 195l-47 54 26-6 17 18 20-16 24 12z" />
      <path fill="#3b2750" d="M0 480 200 360l170 110 190-150 200 165 170-95 190 105 160-120 160 105v140H0z" />
      <path fill="#14532d" d="M0 505c160-55 300-20 430 15s260 5 390-35 270-25 390 20 170 5 230-20v135H0z" />
      <g fill="none" stroke="#86efac" strokeOpacity="0.28" strokeWidth="3">
        <path d="M440 548c120 20 240 5 360-30" /><path d="M420 575c140 25 280 8 430-35" /><path d="M470 602c150 18 300 0 450-45" />
      </g>
      <path fill="#0b3b22" d="M0 560c190-45 330-5 500 30s330 15 480-10 300-45 460 0v40H0z" />
      {houses.map((h) => (
        <g key={`${h.x}-${h.y}`} transform={`translate(${h.x} ${h.y}) scale(${h.s})`}>
          <rect x="-24" y="0" width="48" height="32" fill="#e7d3b1" />
          <path d="M-32 2 0-22 32 2z" fill="#9a3412" />
          <rect x="-14" y="10" width="11" height="12" fill="#fbbf24" />
          <rect x="6" y="10" width="10" height="22" fill="#5b3a22" />
        </g>
      ))}
      <g fill="#062e1a">
        {[60, 92, 312, 340, 1072, 1262, 1300, 1385].map((x, i) => (
          <path key={x} d={`M${x} ${560 - (i % 3) * 6}c-15-18-11-52 0-70 11 18 15 52 0 70zm-2 0h4v18h-4z`} />
        ))}
      </g>
      <g fill="none" stroke="#fde68a" strokeWidth="2.5" strokeLinecap="round" opacity="0.8">
        <path d="M700 190q10-10 20 0 10-10 20 0M760 220q8-8 16 0 8-8 16 0M660 235q7-7 14 0 7-7 14 0" />
      </g>
    </svg>
  );
}
