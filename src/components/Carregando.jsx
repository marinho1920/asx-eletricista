// Tela de abertura: um farol embaçado (oxidado) é polido, a lente fica
// transparente e o farol acende. A animação repete enquanto o app carrega.

const LENS =
  "M16 86 C16 52 42 30 82 24 L196 17 C216 16 229 30 227 50 L223 98 C222 117 207 129 187 129 L54 129 C30 129 16 113 16 86 Z";

const CSS = `
.fl-svg { overflow: visible; display: block; }
.fl-wipe, .fl-pad, .fl-spark, .fl-bloom { transform-box: fill-box; }
.fl-wipe { transform-origin: 0 50%; animation: flWipe 2.8s cubic-bezier(.4,0,.6,1) infinite; }
.fl-pad  { animation: flPad 2.8s cubic-bezier(.4,0,.6,1) infinite, flPadFade 2.8s linear infinite; }
.fl-haze { animation: flHaze 2.8s linear infinite; }
.fl-core { animation: flCore 2.8s linear infinite; }
.fl-bloom { transform-origin: 50% 50%; animation: flBloom 2.8s ease-out infinite; }
.fl-spark { transform-origin: 50% 50%; animation: flSpark 2.8s ease-out infinite; }

@keyframes flWipe {
  0%, 8% { transform: scaleX(0); }
  50%, 90% { transform: scaleX(1); }
  90.01%, 100% { transform: scaleX(0); }
}
@keyframes flPad {
  0%, 8% { transform: translateX(0); }
  50%, 100% { transform: translateX(290px); }
}
@keyframes flPadFade {
  0%, 7% { opacity: 0; }
  10%, 47% { opacity: 1; }
  50%, 100% { opacity: 0; }
}
@keyframes flHaze {
  0%, 50% { opacity: 1; }
  51%, 90% { opacity: 0; }
  100% { opacity: 1; }
}
@keyframes flCore {
  0%, 50% { opacity: .22; }
  53% { opacity: 1; }
  56% { opacity: .55; }
  59%, 88% { opacity: 1; }
  98%, 100% { opacity: .22; }
}
@keyframes flBloom {
  0%, 50% { opacity: 0; transform: scale(.7); }
  62% { opacity: 1; transform: scale(1); }
  88% { opacity: 1; transform: scale(1); }
  98%, 100% { opacity: 0; transform: scale(.7); }
}
@keyframes flSpark {
  0%, 54% { opacity: 0; transform: scale(0) rotate(0deg); }
  62% { opacity: 1; transform: scale(1) rotate(0deg); }
  76%, 100% { opacity: 0; transform: scale(.2) rotate(50deg); }
}

@media (prefers-reduced-motion: reduce) {
  .fl-wipe, .fl-pad, .fl-haze, .fl-core, .fl-bloom, .fl-spark { animation: none; }
  .fl-wipe { transform: scaleX(1); }
  .fl-pad, .fl-spark, .fl-haze { opacity: 0; }
}
`;

export default function Carregando({ texto = "Abrindo seu painel" }) {
  return (
    <div
      role="status"
      aria-live="polite"
      style={{
        minHeight: "100vh",
        background: "#14181F",
        color: "#8A93A3",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        gap: 26,
        fontFamily: "'Inter', ui-sans-serif, system-ui, sans-serif",
      }}
    >
      <style>{CSS}</style>
      <svg className="fl-svg" width="240" height="160" viewBox="0 0 240 160" aria-hidden="true">
        <defs>
          <clipPath id="fl-lens"><path d={LENS} /></clipPath>
          <radialGradient id="fl-bloom-g" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#FFF4D6" stopOpacity=".5" />
            <stop offset="45%" stopColor="#FFE9A8" stopOpacity=".16" />
            <stop offset="100%" stopColor="#FFE9A8" stopOpacity="0" />
          </radialGradient>
          <linearGradient id="fl-glass" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#222B3A" />
            <stop offset="100%" stopColor="#10141B" />
          </linearGradient>
          <linearGradient id="fl-haze-g" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#C9A24A" stopOpacity=".88" />
            <stop offset="100%" stopColor="#8F6B28" stopOpacity=".92" />
          </linearGradient>
          <linearGradient id="fl-pad-g" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#fff" stopOpacity="0" />
            <stop offset="50%" stopColor="#fff" stopOpacity=".6" />
            <stop offset="100%" stopColor="#fff" stopOpacity="0" />
          </linearGradient>
          <radialGradient id="fl-core-g" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#FFFFFF" />
            <stop offset="55%" stopColor="#FFF1C9" />
            <stop offset="100%" stopColor="#FFD97A" stopOpacity=".2" />
          </radialGradient>
          <mask id="fl-mask" maskUnits="userSpaceOnUse" x="-60" y="-20" width="360" height="200">
            <rect x="-60" y="-20" width="360" height="200" fill="#fff" />
            <g transform="skewX(-18)">
              <rect className="fl-wipe" x="-20" y="-20" width="290" height="200" fill="#000" />
            </g>
          </mask>
        </defs>

        {/* brilho do farol aceso */}
        <ellipse className="fl-bloom" cx="120" cy="82" rx="150" ry="104" fill="url(#fl-bloom-g)" />

        {/* carcaça e vidro */}
        <path d={LENS} fill="url(#fl-glass)" stroke="#2F384A" strokeWidth="3" />

        {/* refletores */}
        <g>
          <circle cx="88" cy="84" r="40" fill="#0D1117" stroke="#2F384A" strokeWidth="2" />
          <circle cx="88" cy="84" r="29" fill="none" stroke="#252D3C" strokeWidth="2" />
          <circle className="fl-core" cx="88" cy="84" r="19" fill="url(#fl-core-g)" />
          <circle cx="168" cy="88" r="21" fill="#0D1117" stroke="#2F384A" strokeWidth="2" />
          <circle className="fl-core" cx="168" cy="88" r="11" fill="url(#fl-core-g)" />
          <path className="fl-core" d="M66 43 C102 33 152 30 204 38" fill="none" stroke="var(--accent, #2DD4BF)" strokeWidth="4" strokeLinecap="round" />
        </g>

        {/* reflexo do vidro */}
        <path d="M28 70 C32 48 52 36 84 31" fill="none" stroke="#fff" strokeOpacity=".16" strokeWidth="3" strokeLinecap="round" />

        {/* oxidação (amarelado) que o polimento vai removendo */}
        <g clipPath="url(#fl-lens)">
          <g mask="url(#fl-mask)">
            <g className="fl-haze">
              <path d={LENS} fill="url(#fl-haze-g)" />
              <path d="M30 100 L120 60 M70 118 L170 72 M120 122 L214 86" stroke="#fff" strokeOpacity=".1" strokeWidth="2" strokeLinecap="round" />
            </g>
          </g>
          {/* boina de polimento passando na borda da área limpa */}
          <g transform="skewX(-18)">
            <rect className="fl-pad" x="-38" y="-20" width="36" height="200" fill="url(#fl-pad-g)" />
          </g>
        </g>

        {/* brilho de lente limpa */}
        <g transform="translate(196 42)">
          <path className="fl-spark" d="M0 -20 L4.5 -4.5 L20 0 L4.5 4.5 L0 20 L-4.5 4.5 L-20 0 L-4.5 -4.5 Z" fill="#fff" />
        </g>
      </svg>
      <div style={{ fontSize: 14, letterSpacing: "0.01em" }}>{texto}</div>
    </div>
  );
}
