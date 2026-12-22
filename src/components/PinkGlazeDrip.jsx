const SPRINKLES_FULL = [
  [28, 12, 4.2, "#d9264b"], [48, 22, 3.2, "#f6c43b"], [72, 10, 3.8, "#e63b8c"], [94, 24, 4.4, "#fff8f5"],
  [118, 14, 3.4, "#3aa9c9"], [144, 26, 4.1, "#d9264b"], [168, 11, 3.2, "#dca03c"], [192, 20, 4.3, "#e63b8c"],
  [215, 34, 3.1, "#fff8f5"], [246, 15, 4.0, "#f6c43b"], [272, 24, 3.5, "#d9264b"], [304, 12, 4.2, "#3aa9c9"],
  [330, 22, 3.0, "#e63b8c"], [356, 14, 3.8, "#fff8f5"], [388, 26, 4.1, "#d9264b"], [424, 12, 3.2, "#dca03c"],
  [456, 22, 4.0, "#e63b8c"], [484, 34, 3.3, "#d9264b"], [514, 14, 4.2, "#3aa9c9"], [542, 25, 3.6, "#f6c43b"],
  [578, 12, 3.1, "#fff8f5"], [612, 22, 4.2, "#d9264b"], [648, 15, 3.5, "#e63b8c"], [680, 28, 3.8, "#dca03c"],
  [712, 12, 4.1, "#3aa9c9"], [742, 22, 3.3, "#fff8f5"], [772, 16, 4.0, "#d9264b"], [806, 26, 3.4, "#f6c43b"],
  [842, 12, 4.2, "#e63b8c"], [878, 22, 3.2, "#fff8f5"], [912, 14, 3.9, "#d9264b"], [944, 24, 3.5, "#3aa9c9"],
  [978, 12, 4.1, "#dca03c"], [1012, 26, 3.2, "#e63b8c"], [1048, 14, 4.0, "#d9264b"], [1082, 22, 3.4, "#f6c43b"],
  [1118, 12, 3.8, "#fff8f5"], [1152, 24, 4.3, "#d9264b"], [1186, 14, 3.3, "#3aa9c9"], [1218, 22, 4.1, "#e63b8c"],
  [1246, 12, 3.4, "#f6c43b"], [1274, 26, 4.2, "#d9264b"], [1302, 15, 3.2, "#fff8f5"], [1334, 24, 4.0, "#e63b8c"],
  [1362, 13, 3.6, "#3aa9c9"], [1388, 22, 4.2, "#dca03c"], [1414, 15, 3.5, "#d9264b"],
  [86, 42, 3.4, "#d9264b"], [112, 48, 2.8, "#fff8f5"], [224, 48, 3.2, "#e63b8c"],
  [412, 46, 3.0, "#d9264b"], [446, 52, 2.8, "#f6c43b"], [628, 42, 3.2, "#d9264b"],
  [794, 40, 2.9, "#e63b8c"], [998, 44, 3.3, "#d9264b"], [1142, 46, 3.1, "#f6c43b"],
  [1264, 48, 3.0, "#3aa9c9"], [1312, 42, 3.2, "#d9264b"], [1368, 40, 2.9, "#fff8f5"],
];

const SPRINKLES_COMPACT = [
  [36, 12, 3.6, "#d9264b"], [84, 20, 3.1, "#f6c43b"], [136, 11, 3.8, "#e63b8c"],
  [192, 22, 3.2, "#fff8f5"], [252, 13, 3.9, "#3aa9c9"], [312, 20, 3.3, "#d9264b"],
  [372, 12, 3.5, "#dca03c"], [432, 22, 3.8, "#e63b8c"], [492, 12, 3.2, "#fff8f5"],
  [554, 20, 3.7, "#f6c43b"], [618, 13, 3.9, "#d9264b"], [680, 21, 3.2, "#3aa9c9"],
  [742, 12, 3.8, "#e63b8c"], [806, 20, 3.4, "#fff8f5"], [868, 13, 3.7, "#d9264b"],
  [930, 22, 3.1, "#f6c43b"], [994, 12, 3.8, "#3aa9c9"], [1058, 20, 3.5, "#e63b8c"],
  [1120, 12, 3.6, "#dca03c"], [1182, 21, 3.9, "#d9264b"], [1244, 13, 3.2, "#fff8f5"],
  [1308, 20, 3.8, "#f6c43b"], [1370, 12, 3.6, "#e63b8c"], [1416, 18, 3.4, "#d9264b"],
];

export default function PinkGlazeDrip({ compact = false }) {
  if (compact) {
    // Dedicated FULL-WIDTH 100% edge-to-edge subpage drip (no shrinking, no clipping!)
    return (
      <div className="pink-drip-wrap" aria-hidden="true">
        <svg
          className="pink-drip-svg"
          viewBox="0 0 1440 120"
          preserveAspectRatio="xMidYMin meet"
          xmlns="http://www.w3.org/2000/svg"
        >
          <defs>
            <linearGradient id="pinkGlazeCompact" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#f9b9cc" />
              <stop offset="48%" stopColor="#fbc7d6" />
              <stop offset="100%" stopColor="#ea8aa8" />
            </linearGradient>
            <linearGradient id="pinkGlossCompact" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#ffffff" stopOpacity="0.9" />
              <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
            </linearGradient>
          </defs>

          <path
            fill="url(#pinkGlazeCompact)"
            d="M0,0 L1440,0 L1440,34
               C1408,36 1396,60 1394,82
               C1392,98 1372,98 1368,80
               C1364,58 1352,36 1322,34
               C1288,32 1270,48 1262,64
               C1254,82 1234,82 1228,64
               C1222,46 1200,32 1164,34
               C1124,36 1110,64 1106,96
               C1102,114 1078,114 1074,94
               C1070,62 1054,34 1018,32
               C980,30 960,46 952,62
               C944,78 924,78 918,60
               C912,42 890,32 850,36
               C814,40 800,60 794,84
               C788,100 766,100 762,82
               C758,58 742,36 704,34
               C666,32 642,48 632,62
               C622,76 600,76 594,58
               C588,40 564,30 526,34
               C488,38 474,66 470,96
               C466,114 442,114 438,94
               C434,64 418,36 382,34
               C344,32 324,50 316,66
               C308,82 288,82 282,64
               C276,46 254,32 216,34
               C178,36 164,62 160,92
               C156,110 132,110 128,90
               C124,60 108,34 72,32
               C36,30 16,36 0,40 Z"
          />

          <path d="M142,48 C142,66 142,80 144,90" fill="none" stroke="url(#pinkGlossCompact)" strokeWidth="4" strokeLinecap="round" />
          <path d="M452,48 C452,68 452,84 454,96" fill="none" stroke="url(#pinkGlossCompact)" strokeWidth="4.2" strokeLinecap="round" />
          <path d="M776,48 C776,64 776,76 778,84" fill="none" stroke="url(#pinkGlossCompact)" strokeWidth="3.8" strokeLinecap="round" />
          <path d="M1088,48 C1088,68 1088,84 1090,96" fill="none" stroke="url(#pinkGlossCompact)" strokeWidth="4.2" strokeLinecap="round" />
          <path d="M1380,46 C1380,62 1380,74 1382,82" fill="none" stroke="url(#pinkGlossCompact)" strokeWidth="3.6" strokeLinecap="round" />

          {SPRINKLES_COMPACT.map(([cx, cy, r, fill], idx) => (
            <g key={idx}>
              <circle cx={cx} cy={cy + 1} r={r} fill="rgba(160, 48, 84, 0.2)" />
              <circle cx={cx} cy={cy} r={r} fill={fill} />
              <circle cx={cx - r * 0.25} cy={cy - r * 0.25} r={r * 0.4} fill="#fff" opacity="0.72" />
            </g>
          ))}
        </svg>
      </div>
    );
  }

  return (
    <div className="pink-drip-wrap" aria-hidden="true">
      <svg
        className="pink-drip-svg"
        viewBox="0 0 1440 245"
        preserveAspectRatio="xMidYMin meet"
        xmlns="http://www.w3.org/2000/svg"
      >
        <defs>
          <linearGradient id="pinkGlaze" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#f9b9cc" />
            <stop offset="35%" stopColor="#fbc7d6" />
            <stop offset="78%" stopColor="#f3a1b9" />
            <stop offset="100%" stopColor="#e882a2" />
          </linearGradient>
          <linearGradient id="pinkGloss" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#ffffff" stopOpacity="0.92" />
            <stop offset="60%" stopColor="#fff3f7" stopOpacity="0.45" />
            <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
          </linearGradient>
          <radialGradient id="pearlShine" cx="35%" cy="30%" r="70%">
            <stop offset="0%" stopColor="#ffffff" stopOpacity="0.85" />
            <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
          </radialGradient>
        </defs>

        <path
          fill="url(#pinkGlaze)"
          d="M0,0 L1440,0 L1440,56
             C1414,58 1404,96 1402,138
             C1400,158 1378,162 1374,140
             C1369,108 1364,66 1344,58
             C1322,49 1304,64 1296,86
             C1286,112 1285,176 1282,202
             C1278,224 1252,226 1248,200
             C1243,166 1244,98 1226,74
             C1208,52 1184,58 1170,76
             C1158,92 1154,116 1152,130
             C1149,148 1126,150 1122,130
             C1118,108 1110,74 1086,62
             C1056,46 1030,58 1018,84
             C1008,106 1004,158 998,176
             C992,196 966,196 962,174
             C956,144 958,88 942,66
             C922,38 866,46 822,60
             C784,72 770,98 764,126
             C758,150 732,150 726,124
             C720,98 712,68 684,56
             C648,40 606,52 586,70
             C568,86 558,108 544,122
             C526,140 500,136 496,114
             C492,90 486,68 468,60
             C446,50 434,76 430,118
             C426,162 422,196 416,208
             C410,224 384,224 380,204
             C374,174 378,106 364,76
             C350,48 318,46 298,64
             C282,78 276,104 272,126
             C268,144 242,144 238,122
             C234,98 228,64 202,52
             C168,36 132,48 118,74
             C104,98 102,148 96,172
             C90,192 64,192 60,170
             C54,142 56,82 40,62
             C26,44 10,48 0,56 Z"
        />

        <path d="M74,78 C72,114 72,144 75,164" fill="none" stroke="url(#pinkGloss)" strokeWidth="5" strokeLinecap="round" />
        <ellipse cx="76" cy="171" rx="3.5" ry="5" fill="#fff" opacity="0.8" />
        <path d="M250,76 C249,96 249,112 252,124" fill="none" stroke="url(#pinkGloss)" strokeWidth="4" strokeLinecap="round" />
        <path d="M394,88 C394,132 394,176 398,198" fill="none" stroke="url(#pinkGloss)" strokeWidth="5.4" strokeLinecap="round" />
        <ellipse cx="399" cy="205" rx="3.6" ry="5.5" fill="#fff" opacity="0.85" />
        <path d="M510,74 C510,92 512,106 516,114" fill="none" stroke="url(#pinkGloss)" strokeWidth="4" strokeLinecap="round" />
        <path d="M740,76 C738,98 738,116 741,128" fill="none" stroke="url(#pinkGloss)" strokeWidth="4.2" strokeLinecap="round" />
        <path d="M976,78 C974,116 974,150 978,168" fill="none" stroke="url(#pinkGloss)" strokeWidth="5" strokeLinecap="round" />
        <ellipse cx="979" cy="175" rx="3.4" ry="5" fill="#fff" opacity="0.82" />
        <path d="M1134,82 C1134,102 1134,118 1137,128" fill="none" stroke="url(#pinkGloss)" strokeWidth="3.8" strokeLinecap="round" />
        <path d="M1260,88 C1260,132 1260,174 1264,196" fill="none" stroke="url(#pinkGloss)" strokeWidth="5.4" strokeLinecap="round" />
        <ellipse cx="1265" cy="203" rx="3.6" ry="5.5" fill="#fff" opacity="0.85" />
        <path d="M1384,78 C1384,102 1384,124 1387,138" fill="none" stroke="url(#pinkGloss)" strokeWidth="4" strokeLinecap="round" />

        {SPRINKLES_FULL.map(([cx, cy, r, fill], idx) => (
          <g key={idx}>
            <circle cx={cx} cy={cy + 1.2} r={r} fill="rgba(160, 48, 84, 0.22)" />
            <circle cx={cx} cy={cy} r={r} fill={fill} />
            <circle cx={cx - r * 0.28} cy={cy - r * 0.28} r={r * 0.55} fill="url(#pearlShine)" />
          </g>
        ))}
      </svg>
    </div>
  );
}
