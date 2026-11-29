export function ChristmasHat({ cx, cy, w }: { cx: number; cy: number; w: number }) {
  return (
    <g transform={`translate(${cx} ${cy}) scale(${w / 100})`} aria-hidden="true">
      <path d="M-45 -9 Q-33 -49 -6 -56 Q14 -63 31 -47 L48 -29 Q29 -34 19 -33 Q33 -23 39 -9Z" fill="#b53849" stroke="#742e3c" strokeWidth="2" strokeLinejoin="round" />
      <path d="M-34 -17 Q-24 -40 -6 -48 M9 -49 Q17 -48 23 -43" fill="none" stroke="#e67578" strokeWidth="3" strokeLinecap="round" />
      <path d="M-46 -14 Q-4 -25 40 -13 Q47 -10 43 -1 Q41 3 35 2 Q-4 -7 -42 2 Q-50 3 -50 -5 Q-51 -11 -46 -14Z" fill="#faf3e4" stroke="#c5ccbd" strokeWidth="2" />
      <path d="m-32 -11 3 3 3 -4m5 0 3 3 3 -4m6 0 3 3 3 -3m6 0 3 3 3 -3m6 1 3 3 3 -3" fill="none" stroke="#c9b398" strokeWidth="1.6" strokeLinecap="round" />
      <path d="m-13 -39 2.5 4 4.5 1 -4 2 -1.5 4 -2 -4 -4 -1.5 4 -2Z" fill="#f4cf97" />
      <circle cx="47" cy="-27" r="8" fill="#faf3e4" stroke="#c5ccbd" strokeWidth="2" />
    </g>
  );
}
