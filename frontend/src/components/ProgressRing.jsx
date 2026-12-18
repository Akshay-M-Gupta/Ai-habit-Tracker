export default function ProgressRing({ value = 0, size = 44, stroke = 4, color = "var(--input-border-focus)" }) {
  const pct = Math.max(0,Math.min(100,value));
  const radius = (size-stroke)/2, circumference = 2*Math.PI*radius;
  return <svg aria-hidden="true" width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
    <circle className="ring-bg" cx={size/2} cy={size/2} r={radius} fill="none" strokeWidth={stroke}/>
    <circle cx={size/2} cy={size/2} r={radius} fill="none" strokeWidth={stroke} strokeLinecap="round" strokeDasharray={circumference} strokeDashoffset={circumference*(1-pct/100)} transform={`rotate(-90 ${size/2} ${size/2})`} style={{stroke:color,transition:"stroke-dashoffset .35s ease"}}/>
  </svg>;
}
