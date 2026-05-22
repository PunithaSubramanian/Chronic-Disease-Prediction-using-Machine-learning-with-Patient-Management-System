const C = ['#00c9a7','#0099ff','#ff6b6b','#ffd166','#a855f7','#f97316','#06b6d4'];

export function BarChart({ data = [] }) {
  if (!data.length) {
    return (
      <p style={{ textAlign:'center', padding:'40px', color:'var(--text3)', fontSize:13 }}>
        No data yet — run predictions to see charts
      </p>
    );
  }

  const max = Math.max(...data.map(d => d.count || 0), 1);
  const W = 580;
  const left = 150;
  const right = 36;
  const top = 12;
  const rowH = 30;
  const barH = 18;
  const H = top * 2 + data.length * rowH;

  const shortLabel = (label) => {
    if (!label) return '';
    return label.length > 18 ? `${label.slice(0, 18)}...` : label;
  };

  return (
    <svg viewBox={`0 0 ${W} ${H}`} style={{ width:'100%' }}>
      {data.map((d, i) => {
        const y = top + i * rowH;
        const bw = ((W - left - right) * (d.count || 0)) / max;

        return (
          <g key={i}>
            <title>{`${d.disease || d.month}: ${d.count}`}</title>

            <text
              x={left - 10}
              y={y + 13}
              textAnchor="end"
              fill="#4a5a7a"
              fontSize={10.5}
            >
              {shortLabel(d.disease || d.month)}
            </text>

            <rect
              x={left}
              y={y}
              width={bw}
              height={barH}
              rx={5}
              fill={C[i % C.length]}
              opacity={0.84}
            />

            <text
              x={left + bw + 8}
              y={y + 13}
              fill="#8a9bbf"
              fontSize={11}
            >
              {d.count}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

export function LineChart({ data = [] }) {
  if (!data.length) return <p style={{ textAlign:'center', padding:'40px', color:'var(--text3)', fontSize:13 }}>No data yet</p>;
  const max = Math.max(...data.map(d => d.count), 1);
  const W = 580, H = 150, pad = 36, xS = (W - pad * 2) / Math.max(data.length - 1, 1);
  const pts = data.map((d, i) => ({ x: pad + i * xS, y: H - (d.count / max) * H }));
  const poly = pts.map(p => `${p.x},${p.y}`).join(' ');
  const area = `${pts[0].x},${H} ` + pts.map(p => `${p.x},${p.y}`).join(' ') + ` ${pts.at(-1).x},${H}`;
  return (
    <svg viewBox={`0 0 ${W} ${H + 28}`} style={{ width:'100%' }}>
      <defs>
        <linearGradient id="lg" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%"   stopColor="#00c9a7" stopOpacity=".28" />
          <stop offset="100%" stopColor="#00c9a7" stopOpacity="0"   />
        </linearGradient>
      </defs>
      <polygon points={area} fill="url(#lg)" />
      <polyline points={poly} fill="none" stroke="#00c9a7" strokeWidth="2.4" strokeLinejoin="round" strokeLinecap="round" />
      {pts.map((p, i) => (
        <g key={i}>
          <circle cx={p.x} cy={p.y} r={4} fill="#00c9a7" />
          <text x={p.x} y={H + 16} textAnchor="middle" fill="#4a5a7a" fontSize={11}>{data[i].month}</text>
        </g>
      ))}
    </svg>
  );
}

export function DonutChart({ data = [] }) {
  if (!data.length) return <p style={{ textAlign:'center', padding:'40px', color:'var(--text3)', fontSize:13 }}>No data yet</p>;
  const total = data.reduce((s, d) => s + d.count, 0) || 1;
  const cx = 110, cy = 100, r = 72, ir = 44;
  let angle = -Math.PI / 2;
  const slices = data.map((d, i) => {
    const sweep = (d.count / total) * 2 * Math.PI;
    const x1 = cx + r * Math.cos(angle),    y1 = cy + r * Math.sin(angle);
    angle += sweep;
    const x2 = cx + r * Math.cos(angle),    y2 = cy + r * Math.sin(angle);
    const ix1 = cx + ir * Math.cos(angle - sweep), iy1 = cy + ir * Math.sin(angle - sweep);
    const ix2 = cx + ir * Math.cos(angle),  iy2 = cy + ir * Math.sin(angle);
    const lg = sweep > Math.PI ? 1 : 0;
    return {
      path: `M${x1},${y1} A${r},${r} 0 ${lg},1 ${x2},${y2} L${ix2},${iy2} A${ir},${ir} 0 ${lg},0 ${ix1},${iy1} Z`,
      color: C[i % C.length], label: d.disease, count: d.count,
    };
  });
  return (
    <div style={{ display:'flex', alignItems:'center', gap:14 }}>
      <svg viewBox="0 0 220 200" style={{ width:180, flexShrink:0 }}>
        {slices.map((s, i) => <path key={i} d={s.path} fill={s.color} opacity={.84} />)}
        <text x={cx} y={cy + 5}  textAnchor="middle" fill="#e8edf5" fontSize={14} fontWeight="700">{total}</text>
        <text x={cx} y={cy + 18} textAnchor="middle" fill="#4a5a7a" fontSize={9}>total</text>
      </svg>
      <div style={{ display:'flex', flexDirection:'column', gap:7, flex:1 }}>
        {slices.map((s, i) => (
          <div key={i} style={{ display:'flex', alignItems:'center', gap:7, fontSize:12 }}>
            <div style={{ width:10, height:10, borderRadius:3, background:s.color, flexShrink:0 }} />
            <span style={{ color:'var(--text2)', flex:1 }}>{s.label}</span>
            <span style={{ color:'var(--text3)' }}>{s.count}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
