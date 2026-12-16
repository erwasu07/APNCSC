import React from 'react';

/**
 * Original inline SVG artwork depicting Kashmir's Dal Lake, Zabarwan snow-capped
 * mountains, glowing golden sun, Chinar/pine shoreline, and a traditional Shikara
 * boat with oarsman. Responsive compositions match both wide desktop hero framing
 * and compact mobile bottom framing.
 */
export default function DalLakeHeroArt() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none select-none overflow-hidden"
    >
      {/* ==================================================================== */}
      {/* DESKTOP HERO SCENIC BACKDROP (lg+: right-anchored vista fading left) */}
      {/* ==================================================================== */}
      <div className="hidden lg:block absolute inset-0">
        <svg
          viewBox="0 0 1180 390"
          preserveAspectRatio="xMaxYMax slice"
          className="w-full h-full block"
          xmlns="http://www.w3.org/2000/svg"
        >
          <defs>
            {/* Sky gradients (Light + Dark mode via CSS variables / stops) */}
            <linearGradient id="dal-sky-light" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#EFF5FF" />
              <stop offset="52%" stopColor="#DCEBFF" />
              <stop offset="100%" stopColor="#C4DDFF" />
            </linearGradient>
            <linearGradient id="dal-sky-dark" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#0E1B36" />
              <stop offset="55%" stopColor="#152B56" />
              <stop offset="100%" stopColor="#1D3A72" />
            </linearGradient>

            {/* Sun & Halo */}
            <radialGradient id="dal-sun-glow" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#FDE68A" stopOpacity="0.95" />
              <stop offset="42%" stopColor="#FCD34D" stopOpacity="0.45" />
              <stop offset="100%" stopColor="#FDE68A" stopOpacity="0" />
            </radialGradient>

            {/* Mountains */}
            <linearGradient id="dal-mtn-far" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#9BC0ED" stopOpacity="0.6" />
              <stop offset="100%" stopColor="#77A3DA" stopOpacity="0.75" />
            </linearGradient>
            <linearGradient id="dal-mtn-main" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#86B1E6" />
              <stop offset="100%" stopColor="#5D8ECA" />
            </linearGradient>
            <linearGradient id="dal-mtn-shade" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#6594CE" />
              <stop offset="100%" stopColor="#4A77B5" />
            </linearGradient>

            {/* Dal Lake Water */}
            <linearGradient id="dal-water-grad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#6AA1DF" />
              <stop offset="45%" stopColor="#5289CC" />
              <stop offset="100%" stopColor="#3E73B8" />
            </linearGradient>
            <linearGradient id="dal-water-grad-dark" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#1E3F7A" />
              <stop offset="50%" stopColor="#173263" />
              <stop offset="100%" stopColor="#11264D" />
            </linearGradient>

            {/* Left readable scrim */}
            <linearGradient id="dal-text-scrim-light" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#F2F7FF" stopOpacity="0.98" />
              <stop offset="44%" stopColor="#E9F2FF" stopOpacity="0.92" />
              <stop offset="64%" stopColor="#E3EFFF" stopOpacity="0.45" />
              <stop offset="82%" stopColor="#DCEBFF" stopOpacity="0" />
            </linearGradient>
            <linearGradient id="dal-text-scrim-dark" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#0E1B36" stopOpacity="0.98" />
              <stop offset="46%" stopColor="#102041" stopOpacity="0.92" />
              <stop offset="68%" stopColor="#142952" stopOpacity="0.48" />
              <stop offset="86%" stopColor="#17305F" stopOpacity="0" />
            </linearGradient>
          </defs>

          {/* Base Sky */}
          <rect width="1180" height="390" fill="url(#dal-sky-light)" className="dark:hidden" />
          <rect width="1180" height="390" fill="url(#dal-sky-dark)" className="hidden dark:block" />

          {/* Soft Distant Mist Clouds */}
          <ellipse cx="770" cy="110" rx="180" ry="26" fill="#FFFFFF" fillOpacity="0.38" className="dark:opacity-10" />
          <ellipse cx="990" cy="76" rx="135" ry="20" fill="#FFFFFF" fillOpacity="0.32" className="dark:opacity-10" />

          {/* Glowing Sun */}
          <circle cx="988" cy="112" r="98" fill="url(#dal-sun-glow)" />
          <circle cx="988" cy="112" r="52" fill="#FDE68A" fillOpacity="0.35" />
          <circle cx="988" cy="112" r="34" fill="#FDE68A" fillOpacity="0.88" />

          {/* Distant Foothills Ridge */}
          <path
            d="M440 285 L540 218 L630 250 L725 186 L825 235 L920 198 L1040 245 L1180 195 L1180 305 L440 305 Z"
            fill="url(#dal-mtn-far)"
            className="dark:opacity-55"
          />

          {/* Left-Center Snow Peak */}
          <g className="dark:opacity-80">
            <polygon points="625,286 732,126 845,286" fill="url(#dal-mtn-main)" />
            <polygon points="732,126 845,286 772,286 742,190" fill="url(#dal-mtn-shade)" />
            {/* Snow Cap */}
            <polygon
              points="732,126 694,183 715,176 730,192 746,174 767,180"
              fill="#F8FBFF"
              fillOpacity="0.92"
            />
          </g>

          {/* Dominant Right Zabarwan Peaks */}
          <g className="dark:opacity-85">
            <polygon points="840,286 1045,74 1190,235 1190,286" fill="url(#dal-mtn-main)" />
            <polygon points="1045,74 1190,235 1190,286 1052,286 1056,160" fill="url(#dal-mtn-shade)" />
            <polygon
              points="1045,74 983,138 1012,130 1034,149 1054,128 1076,144 1094,126"
              fill="#FFFFFF"
              fillOpacity="0.94"
            />
            {/* Secondary Right Shoulder */}
            <polygon points="940,286 1125,112 1210,210 1210,286" fill="#6895CE" fillOpacity="0.72" />
            <polygon
              points="1125,112 1084,151 1106,146 1122,160 1140,144 1162,154"
              fill="#F8FBFF"
              fillOpacity="0.88"
            />
          </g>

          {/* Flying Birds Silhouettes */}
          <g stroke="#29487D" strokeWidth="2.1" fill="none" strokeLinecap="round" strokeLinejoin="round" className="dark:stroke-slate-300/75">
            <path d="M842 106 Q848 99 854 106 Q860 99 866 106" />
            <path d="M884 124 Q889 119 894 124 Q899 119 904 124" strokeWidth="1.8" />
            <path d="M808 134 Q812 130 816 134 Q820 130 824 134" strokeWidth="1.5" />
          </g>

          {/* Far Shoreline Pine & Chinar Forest Silhouette */}
          <path
            d="M420 294 L465 288 L490 278 L512 287 L544 274 L564 285 L598 268 L618 282 L646 262 L668 279 L698 256 L722 276 L748 252 L772 274 L796 244 L818 270 L842 238 L866 268 L890 232 L914 264 L938 228 L964 260 L988 220 L1012 256 L1038 216 L1062 254 L1088 214 L1112 250 L1138 212 L1162 246 L1180 224 L1180 298 L420 298 Z"
            fill="#1D3B6F"
            className="dark:fill-[#0C1D3F]"
          />
          {/* Rounded Chinar Tree Crown Accents on Bank */}
          <g fill="#264882" className="dark:fill-[#132954]">
            <ellipse cx="705" cy="276" rx="22" ry="12" />
            <ellipse cx="835" cy="268" rx="26" ry="14" />
            <ellipse cx="972" cy="262" rx="30" ry="15" />
            <ellipse cx="1102" cy="258" rx="34" ry="16" />
          </g>

          {/* Dal Lake Water Plane */}
          <rect x="0" y="294" width="1180" height="96" fill="url(#dal-water-grad)" className="dark:hidden" />
          <rect x="0" y="294" width="1180" height="96" fill="url(#dal-water-grad-dark)" className="hidden dark:block" />

          {/* Sun Shimmer & Water Reflections */}
          <g fill="#FDE68A" fillOpacity="0.34">
            <rect x="945" y="303" width="84" height="3" rx="1.5" />
            <rect x="958" y="311" width="60" height="2.5" rx="1.25" />
            <rect x="965" y="319" width="46" height="2" rx="1" />
            <rect x="974" y="328" width="28" height="2" rx="1" />
          </g>
          <g fill="#FFFFFF" fillOpacity="0.28">
            <rect x="650" y="308" width="90" height="2" rx="1" />
            <rect x="760" y="320" width="110" height="2" rx="1" />
            <rect x="590" y="344" width="120" height="2" rx="1" />
            <rect x="830" y="356" width="145" height="2.5" rx="1.25" />
            <rect x="1030" y="336" width="95" height="2" rx="1" />
          </g>

          {/* Traditional Kashmiri Shikara Boat */}
          <g transform="translate(815, 294)">
            {/* Subtle Hull Shadow / Ripple */}
            <ellipse cx="78" cy="40" rx="88" ry="5.5" fill="#1D437A" fillOpacity="0.38" />
            <path d="M12 43 Q78 48 150 42" stroke="#FFFFFF" strokeOpacity="0.45" strokeWidth="1.5" fill="none" />

            {/* Canopy Posts */}
            <line x1="54" y1="13" x2="54" y2="33" stroke="#1E293B" strokeWidth="2.2" />
            <line x1="94" y1="13" x2="94" y2="33" stroke="#1E293B" strokeWidth="2.2" />

            {/* Passenger Silhouette Seated Inside */}
            <circle cx="71" cy="23" r="4" fill="#1E293B" />
            <path d="M64 34 Q71 27 79 34 Z" fill="#1E293B" />

            {/* Shikara Saffron-Coral Canopy */}
            <path
              d="M44 14 Q74 2 104 14 L100 18 Q74 10 48 18 Z"
              fill="#EA580C"
            />
            <path
              d="M48 15 Q74 7 100 15 L98 20 Q74 14 50 20 Z"
              fill="#F59E0B"
            />

            {/* Oarsman at Stern */}
            <circle cx="122" cy="18" r="4.2" fill="#182644" />
            <path d="M116 33 Q122 22 128 33 Z" fill="#182644" />
            {/* Long Wooden Paddle */}
            <line x1="120" y1="24" x2="146" y2="48" stroke="#182644" strokeWidth="2" strokeLinecap="round" />
            <ellipse cx="147" cy="49" rx="4.5" ry="2.2" transform="rotate(35 147 49)" fill="#182644" />

            {/* Pointed Shikara Hull */}
            <path
              d="M2 24 Q24 34 52 33 L118 33 Q138 32 152 24 Q138 38 118 40 L42 40 Q18 39 2 24 Z"
              fill="#1E293B"
            />
            {/* Warm Wood Trim */}
            <path
              d="M16 30 Q45 34 118 34 Q135 33 144 29"
              stroke="#F59E0B"
              strokeOpacity="0.85"
              strokeWidth="1.4"
              fill="none"
            />
          </g>

          {/* Smooth Readable Scrim Behind Left Text & Search Form */}
          <rect width="740" height="390" fill="url(#dal-text-scrim-light)" className="dark:hidden" />
          <rect width="740" height="390" fill="url(#dal-text-scrim-dark)" className="hidden dark:block" />
        </svg>
      </div>

      {/* ==================================================================== */}
      {/* MOBILE HERO SCENIC FOOTER ART (below text & Popular pills, clean view) */}
      {/* ==================================================================== */}
      <div className="lg:hidden relative w-full h-[148px] sm:h-[172px] -mt-2">
        <svg
          viewBox="0 0 440 160"
          preserveAspectRatio="xMidYMax slice"
          className="w-full h-full block"
          xmlns="http://www.w3.org/2000/svg"
        >
          <defs>
            <linearGradient id="dal-mob-fade-light" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#E6F0FF" stopOpacity="1" />
              <stop offset="28%" stopColor="#DCEBFF" stopOpacity="0.35" />
              <stop offset="100%" stopColor="#DCEBFF" stopOpacity="0" />
            </linearGradient>
            <linearGradient id="dal-mob-fade-dark" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#122449" stopOpacity="1" />
              <stop offset="28%" stopColor="#152B56" stopOpacity="0.35" />
              <stop offset="100%" stopColor="#152B56" stopOpacity="0" />
            </linearGradient>
            <linearGradient id="dal-mob-water" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#6AA1DF" />
              <stop offset="100%" stopColor="#3B6FB4" />
            </linearGradient>
            <linearGradient id="dal-mob-water-dark" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#1E3F7A" />
              <stop offset="100%" stopColor="#11264D" />
            </linearGradient>
          </defs>

          {/* Golden Sun */}
          <circle cx="305" cy="48" r="48" fill="#FDE68A" fillOpacity="0.28" />
          <circle cx="305" cy="48" r="26" fill="#FDE68A" fillOpacity="0.86" />

          {/* Far Mist Ridge */}
          <path
            d="M0 104 L68 72 L134 90 L215 62 L292 86 L362 66 L440 94 L440 112 L0 112 Z"
            fill="#98BEEB"
            fillOpacity="0.58"
            className="dark:opacity-45"
          />

          {/* Left Snow Peak */}
          <polygon points="48,108 148,36 244,108" fill="#7CA8DF" className="dark:opacity-75" />
          <polygon points="148,36 244,108 182,108 156,64" fill="#5A89C4" className="dark:opacity-75" />
          <polygon points="148,36 121,56 138,53 148,63 160,52 174,56" fill="#FFFFFF" fillOpacity="0.92" />

          {/* Right Snow Peak */}
          <polygon points="222,108 358,24 445,94 445,108" fill="#77A4DC" className="dark:opacity-80" />
          <polygon points="358,24 445,94 445,108 362,108 366,58" fill="#5282BF" className="dark:opacity-80" />
          <polygon points="358,24 326,45 344,41 356,52 370,40 388,46" fill="#FFFFFF" fillOpacity="0.94" />

          {/* Birds */}
          <g stroke="#29487D" strokeWidth="1.6" fill="none" strokeLinecap="round" className="dark:stroke-slate-300/75">
            <path d="M222 44 Q226 39 230 44 Q234 39 238 44" />
            <path d="M248 56 Q251 52 254 56 Q257 52 260 56" />
          </g>

          {/* Pine & Chinar Treeline */}
          <path
            d="M0 108 L18 92 L34 103 L52 84 L68 100 L88 82 L106 99 L126 84 L144 101 L168 92 L190 103 L216 95 L242 103 L268 88 L290 100 L314 82 L338 99 L364 78 L388 97 L412 79 L440 96 L440 110 L0 110 Z"
            fill="#1D3B6F"
            className="dark:fill-[#0C1D3F]"
          />

          {/* Dal Lake Water */}
          <rect x="0" y="108" width="440" height="52" fill="url(#dal-mob-water)" className="dark:hidden" />
          <rect x="0" y="108" width="440" height="52" fill="url(#dal-mob-water-dark)" className="hidden dark:block" />

          {/* Shimmer Ripples */}
          <g fill="#FDE68A" fillOpacity="0.34">
            <rect x="282" y="114" width="46" height="2" rx="1" />
            <rect x="291" y="120" width="28" height="1.8" rx="0.9" />
          </g>
          <g fill="#FFFFFF" fillOpacity="0.28">
            <rect x="64" y="120" width="60" height="1.8" rx="0.9" />
            <rect x="148" y="138" width="76" height="2" rx="1" />
            <rect x="330" y="144" width="66" height="1.8" rx="0.9" />
          </g>

          {/* Mobile Shikara Boat */}
          <g transform="translate(216, 108) scale(0.76)">
            <ellipse cx="78" cy="40" rx="84" ry="5" fill="#1D437A" fillOpacity="0.36" />
            <line x1="54" y1="13" x2="54" y2="33" stroke="#1E293B" strokeWidth="2.2" />
            <line x1="94" y1="13" x2="94" y2="33" stroke="#1E293B" strokeWidth="2.2" />
            <circle cx="71" cy="23" r="4" fill="#1E293B" />
            <path d="M64 34 Q71 27 79 34 Z" fill="#1E293B" />
            <path d="M44 14 Q74 2 104 14 L100 18 Q74 10 48 18 Z" fill="#EA580C" />
            <path d="M48 15 Q74 7 100 15 L98 20 Q74 14 50 20 Z" fill="#F59E0B" />
            <circle cx="122" cy="18" r="4.2" fill="#182644" />
            <path d="M116 33 Q122 22 128 33 Z" fill="#182644" />
            <line x1="120" y1="24" x2="146" y2="48" stroke="#182644" strokeWidth="2.2" strokeLinecap="round" />
            <ellipse cx="147" cy="49" rx="4.5" ry="2.2" transform="rotate(35 147 49)" fill="#182644" />
            <path
              d="M2 24 Q24 34 52 33 L118 33 Q138 32 152 24 Q138 38 118 40 L42 40 Q18 39 2 24 Z"
              fill="#1E293B"
            />
            <path d="M16 30 Q45 34 118 34 Q135 33 144 29" stroke="#F59E0B" strokeWidth="1.5" fill="none" />
          </g>

          {/* Soft Top Blend into Mobile Hero Sky */}
          <rect width="440" height="44" fill="url(#dal-mob-fade-light)" className="dark:hidden" />
          <rect width="440" height="44" fill="url(#dal-mob-fade-dark)" className="hidden dark:block" />
        </svg>
      </div>
    </div>
  );
}
