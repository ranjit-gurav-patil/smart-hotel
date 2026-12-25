import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Users, QrCode, ShoppingBag, ChefHat, Flame, BellRing,
  CreditCard, CheckCircle2, Play, Pause, ChevronLeft, ChevronRight,
} from 'lucide-react';

const SCENES = [
  { id: 'arrive', step: '01', title: 'Welcome to Table 7', subtitle: 'A smiling family enters the warm golden dining hall and settles in.', badge: 'Scene 1 · Dining Hall', icon: Users, accent: '#FBBF24' },
  { id: 'scan', step: '02', title: 'One Quick QR Scan', subtitle: 'Phone hovers over the table tent — green beam unlocks the menu instantly.', badge: 'Scene 2 · Contactless', icon: QrCode, accent: '#34D399' },
  { id: 'order', step: '03', title: 'Picking Favorites', subtitle: 'Tapping Chef’s Specials & Bestsellers — dishes float straight into the cart.', badge: 'Scene 3 · Ordering', icon: ShoppingBag, accent: '#FB923C' },
  { id: 'kitchen', step: '04', title: 'Straight to the Kitchen', subtitle: 'Live ticket flies into the glowing brick kitchen KDS with an instant chime.', badge: 'Scene 4 · Open Kitchen', icon: ChefHat, accent: '#38BDF8' },
  { id: 'cooking', step: '05', title: 'Cooking Live Over Flame', subtitle: 'Chef stirs the steaming copper handi while KDS dish timers tick down.', badge: 'Scene 5 · Live Prep', icon: Flame, accent: '#F97316' },
  { id: 'serve', step: '06', title: 'Served Piping Hot', subtitle: 'Captain glides across the floor carrying a steaming silver cloche platter.', badge: 'Scene 6 · Table Service', icon: BellRing, accent: '#FDE047' },
  { id: 'pay', step: '07', title: 'Easy Split & Payment', subtitle: 'Thermal POS receipt prints cleanly — UPI / Card / Cash verified in seconds.', badge: 'Scene 7 · Settlement', icon: CreditCard, accent: '#C4B5FD' },
  { id: 'closed', step: '08', title: 'Happy Guests, Free Table', subtitle: 'Digital GST invoice sent, family waves goodbye & Table 7 resets green.', badge: 'Scene 8 · Ready Again', icon: CheckCircle2, accent: '#4ADE80' },
];

/* Animated bokeh dust motes for movie-theater depth */
const BOKEH = [
  { x: 64, y: 42, r: 5, d: 0 },
  { x: 162, y: 86, r: 3.5, d: 0.7 },
  { x: 268, y: 38, r: 6, d: 1.4 },
  { x: 380, y: 74, r: 4, d: 0.4 },
  { x: 488, y: 52, r: 5.5, d: 1.8 },
  { x: 560, y: 112, r: 3, d: 2.1 },
  { x: 118, y: 148, r: 4.5, d: 1.2 },
  { x: 432, y: 132, r: 3.5, d: 0.9 },
];

/* Rich Painted Dining Hall Background (ZERO white background!) */
function DiningHallBackdrop() {
  return (
    <g>
      <defs>
        <linearGradient id="wallGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#3B1410" />
          <stop offset="48%" stopColor="#6D2316" />
          <stop offset="100%" stopColor="#9A3B19" />
        </linearGradient>
        <linearGradient id="sunsetSky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#431C53" />
          <stop offset="48%" stopColor="#C84B31" />
          <stop offset="100%" stopColor="#FBBF24" />
        </linearGradient>
        <linearGradient id="floorWood" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#7C2D12" />
          <stop offset="50%" stopColor="#5C1F0C" />
          <stop offset="100%" stopColor="#3B1206" />
        </linearGradient>
        <radialGradient id="lampGlow" cx="50%" cy="20%" r="60%">
          <stop offset="0%" stopColor="#FEF08A" stopOpacity="0.65" />
          <stop offset="55%" stopColor="#F59E0B" stopOpacity="0.18" />
          <stop offset="100%" stopColor="#F59E0B" stopOpacity="0" />
        </radialGradient>
      </defs>

      {/* Warm terracotta heritage plaster wall */}
      <rect width="640" height="232" fill="url(#wallGrad)" />
      {/* Wainscoting wood paneling */}
      <rect y="182" width="640" height="50" fill="#4A1A0D" />
      <rect y="182" width="640" height="4" fill="#D97706" opacity="0.65" />
      {[40, 120, 200, 280, 360, 440, 520, 600].map((px) => (
        <rect key={px} x={px - 28} y="192" width="56" height="32" rx="4" fill="#3B140A" stroke="#92400E" strokeWidth="1" opacity="0.7" />
      ))}

      {/* Two Heritage Arched Sunset Windows */}
      {[106, 534].map((wx) => (
        <g key={wx} transform={`translate(${wx}, 118)`}>
          <path d="M-46 58 V-18 C-46 -46 46 -46 46 -18 V58 Z" fill="url(#sunsetSky)" stroke="#F59E0B" strokeWidth="4" />
          {/* Distant warm evening hills & twinkling city lights */}
          <path d="M-44 36 Q-18 18 10 34 Q28 22 44 38 V56 H-44 Z" fill="#4A1C2F" opacity="0.85" />
          <circle cx="-18" cy="44" r="2" fill="#FEF08A" />
          <circle cx="8" cy="47" r="1.8" fill="#FDE68A" />
          <circle cx="24" cy="42" r="2" fill="#FEF08A" />
          <line x1="0" y1="-44" x2="0" y2="56" stroke="#78350F" strokeWidth="2.5" />
          <line x1="-44" y1="8" x2="44" y2="8" stroke="#78350F" strokeWidth="2.5" />
          {/* Curtain drapes */}
          <path d="M-48 -30 Q-34 8 -46 58 H-54 V-32 Z" fill="#881337" />
          <path d="M48 -30 Q34 8 46 58 H54 V-32 Z" fill="#881337" />
        </g>
      ))}

      {/* Framed Warm Wall Art in Center */}
      <g transform="translate(320, 96)">
        <rect x="-44" y="-26" width="88" height="52" rx="6" fill="#431407" stroke="#FBBF24" strokeWidth="3" />
        <rect x="-36" y="-19" width="72" height="38" rx="3" fill="#9A3412" />
        <circle cx="-10" cy="-2" r="12" fill="#FBBF24" opacity="0.85" />
        <path d="M-34 17 Q0 -8 34 17 Z" fill="#7C2D12" />
      </g>

      {/* Fairy light garland draped across ceiling */}
      <path d="M0 16 Q160 58 320 22 Q480 60 640 14" stroke="#FDE68A" strokeWidth="1.6" fill="none" opacity="0.7" />
      {[42, 94, 148, 206, 266, 326, 386, 444, 502, 558, 608].map((lx, i) => {
        const ly = i % 2 === 0 ? 30 + (i === 2 || i === 8 ? 10 : 0) : 40;
        return (
          <motion.circle
            key={lx}
            cx={lx}
            cy={ly}
            r="4.2"
            fill="#FEF08A"
            animate={{ opacity: [0.55, 1, 0.55] }}
            transition={{ duration: 1.8 + (i % 3) * 0.5, repeat: Infinity }}
          />
        );
      })}

      {/* Warm Brass Pendant Lamps casting volumetric light cone */}
      <g transform="translate(320, 0)">
        <polygon points="-24,52 24,52 195,295 -195,295" fill="url(#lampGlow)" />
        <line x1="0" y1="0" x2="0" y2="42" stroke="#FDE68A" strokeWidth="3" />
        <path d="M-34 52 Q0 24 34 52 Z" fill="url(#brassLamp)" stroke="#FEF08A" strokeWidth="1.5" />
        <ellipse cx="0" cy="52" rx="18" ry="5" fill="#FFFBEB" />
      </g>
      <defs>
        <linearGradient id="brassLamp" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#FDE047" />
          <stop offset="100%" stopColor="#B45309" />
        </linearGradient>
      </defs>

      {/* Rich Walnut & Perspective Wood Floor */}
      <rect y="232" width="640" height="108" fill="url(#floorWood)" />
      {[-120, 40, 180, 320, 460, 600, 760].map((fx, i) => (
        <line key={i} x1={320 + (fx - 320) * 0.55} y1="232" x2={fx} y2="340" stroke="#2D0D04" strokeWidth="1.4" opacity="0.45" />
      ))}

      {/* Potted Tropical Palms flanking stage */}
      {[34, 606].map((px, idx) => (
        <g key={px} transform={`translate(${px}, 238)`}>
          <path d={idx === 0 ? 'M0 -18 Q-22 -52 -10 -78 Q2 -50 4 -18 Z' : 'M0 -18 Q22 -52 10 -78 Q-2 -50 -4 -18 Z'} fill="#15803D" />
          <path d="M0 -18 Q18 -46 28 -68 Q8 -40 2 -18 Z" fill="#16A34A" />
          <path d="M0 -18 Q-18 -44 -28 -60 Q-8 -36 -2 -18 Z" fill="#22C55E" />
          <path d="M-16 -16 H16 L12 14 H-12 Z" fill="#B45309" stroke="#F59E0B" strokeWidth="1.5" />
        </g>
      ))}

      {/* Floating warm bokeh dust motes */}
      {BOKEH.map((b, i) => (
        <motion.circle
          key={i}
          cx={b.x}
          cy={b.y}
          r={b.r}
          fill="#FEF08A"
          opacity="0.28"
          animate={{ y: [0, -14, 0], opacity: [0.16, 0.44, 0.16] }}
          transition={{ duration: 3.4 + (i % 3), delay: b.d, repeat: Infinity }}
        />
      ))}
    </g>
  );
}

/* Rich Brick & Brass Open Kitchen Backdrop (Scenes 4 & 5) */
function OpenKitchenBackdrop() {
  return (
    <g>
      <defs>
        <linearGradient id="kWall" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#431407" />
          <stop offset="100%" stopColor="#7C2D12" />
        </linearGradient>
        <radialGradient id="kHoodGlow" cx="50%" cy="20%" r="60%">
          <stop offset="0%" stopColor="#FDE68A" stopOpacity="0.5" />
          <stop offset="100%" stopColor="#F59E0B" stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect width="640" height="232" fill="url(#kWall)" />
      {/* Warm Brick Pattern */}
      {[28, 56, 84, 112, 140, 168].map((ry, row) => (
        <g key={ry} opacity="0.22">
          {[0, 64, 128, 192, 256, 320, 384, 448, 512, 576].map((rx) => (
            <rect key={rx} x={rx + (row % 2 === 0 ? 0 : 32)} y={ry} width="58" height="22" rx="3" fill="#9A3412" stroke="#F59E0B" strokeWidth="1" />
          ))}
        </g>
      ))}
      {/* Hanging Copper Pots */}
      <line x1="80" y1="42" x2="560" y2="42" stroke="#FBBF24" strokeWidth="4" />
      {[120, 185, 455, 520].map((px) => (
        <g key={px} transform={`translate(${px}, 42)`}>
          <line x1="0" y1="0" x2="0" y2="24" stroke="#FDE68A" strokeWidth="2.5" />
          <ellipse cx="0" cy="36" rx="18" ry="14" fill="#EA580C" stroke="#FDE047" strokeWidth="2" />
          <circle cx="0" cy="33" r="6" fill="#FDBA74" opacity="0.55" />
        </g>
      ))}
      {/* Stainless Overhead Hood & Glow */}
      <polygon points="180,26 460,26 510,82 130,82" fill="#64748B" stroke="#CBD5E1" strokeWidth="2" />
      <polygon points="145,82 495,82 590,290 50,290" fill="url(#kHoodGlow)" />
      {/* Warm Butcher Block Counter */}
      <rect y="220" width="640" height="22" fill="#B45309" stroke="#FBBF24" strokeWidth="2" />
      <rect y="242" width="640" height="98" fill="#431407" />
      {BOKEH.map((b, i) => (
        <motion.circle key={i} cx={b.x} cy={b.y} r={b.r} fill="#FDBA74" opacity="0.25" animate={{ y: [0, -18, 0] }} transition={{ duration: 2.8 + i * 0.3, repeat: Infinity }} />
      ))}
    </g>
  );
}

/* Expressive Animated Movie Character */
function MovieCharacter({ x, y, role = 'father', scale = 1, wave = false }) {
  const styles = {
    father: { skin: '#E0AC69', shirt: '#0F766E', collar: '#CCFBF1', hair: '#23140E', beard: true, bindi: false, bun: false },
    mother: { skin: '#EAC086', shirt: '#BE123C', collar: '#FDE68A', hair: '#1E110C', beard: false, bindi: true, bun: true },
    kid: { skin: '#EDC28E', shirt: '#F59E0B', collar: '#FFFBEB', hair: '#2B160C', beard: false, bindi: false, bun: false },
    waiter: { skin: '#E2AE73', shirt: '#FFFDF8', vest: '#065F46', collar: '#064E3B', hair: '#1F120D', bowtie: true },
    chef: { skin: '#DDA162', shirt: '#FFFDF8', collar: '#EA580C', hair: '#26150E', beard: true, toque: true },
  };
  const s = styles[role] || styles.father;

  return (
    <motion.g
      transform={`translate(${x}, ${y}) scale(${scale})`}
      animate={{ y: [y, y - 3, y] }}
      transition={{ duration: 3.1, repeat: Infinity, ease: 'easeInOut' }}
    >
      {/* Shoulders & Torso */}
      <rect x="-20" y="20" width="40" height="54" rx="16" fill={s.shirt} />
      {s.vest && <path d="M-19 26 H19 V68 H-19 Z" fill={s.vest} />}
      {s.vest && <path d="M-7 20 L0 38 L7 20 Z" fill="#FFFDF8" />}
      {/* Collar / Neckerchief */}
      {s.toque ? (
        <path d="M-11 21 Q0 32 11 21 L6 33 H-6 Z" fill="#EA580C" />
      ) : (
        <path d="M-8 20 L0 29 L8 20" stroke={s.collar} strokeWidth="2.8" fill="none" />
      )}
      {s.bowtie && <path d="M-6 27 L0 30 L6 27 L6 33 L0 30 L-6 33 Z" fill="#DC2626" />}
      {/* Waving Arm */}
      {wave ? (
        <motion.path
          d="M18 32 Q36 20 34 2"
          stroke={s.skin}
          strokeWidth="8.5"
          strokeLinecap="round"
          fill="none"
          animate={{ rotate: [0, 14, -6, 12, 0] }}
          transition={{ duration: 1.5, repeat: Infinity }}
          style={{ transformOrigin: '18px 32px' }}
        />
      ) : (
        <path d="M18 34 Q24 48 18 62" stroke={s.skin} strokeWidth="8" strokeLinecap="round" fill="none" />
      )}
      {/* Hair bun with jasmine gajra */}
      {s.bun && (
        <g>
          <circle cx="-18" cy="-8" r="11" fill={s.hair} />
          <path d="M-24 -15 Q-14 -19 -10 -10" stroke="#FFFBEB" strokeWidth="3" strokeDasharray="3 2" fill="none" />
        </g>
      )}
      {/* Neck & Head */}
      <rect x="-6" y="13" width="12" height="10" rx="4" fill={s.skin} />
      <circle cx="0" cy="-2" r="20" fill={s.skin} />
      {/* Hair */}
      <path d="M-20 -4 C-20 -26 20 -26 20 -4 C12 -14 -12 -14 -20 -4 Z" fill={s.hair} />
      {/* Chef pleated Toque Hat */}
      {s.toque && (
        <g transform="translate(0, -18)">
          <rect x="-18" y="-12" width="36" height="16" rx="4" fill="#FFFFFF" stroke="#E2E8F0" strokeWidth="1.5" />
          <circle cx="-11" cy="-22" r="12" fill="#FFFFFF" />
          <circle cx="0" cy="-27" r="14" fill="#FFFFFF" />
          <circle cx="11" cy="-22" r="12" fill="#FFFFFF" />
        </g>
      )}
      {/* Blinking eyes */}
      <motion.g animate={{ scaleY: [1, 1, 0.1, 1, 1] }} transition={{ duration: 4.2, times: [0, 0.46, 0.49, 0.52, 1], repeat: Infinity }} style={{ transformOrigin: '0px -2px' }}>
        <circle cx="-6.5" cy="-2" r="2.6" fill="#23140E" />
        <circle cx="6.5" cy="-2" r="2.6" fill="#23140E" />
        <circle cx="-5.8" cy="-3" r="0.9" fill="#FFFFFF" />
        <circle cx="7.2" cy="-3" r="0.9" fill="#FFFFFF" />
      </motion.g>
      {/* Rosy cheeks & bindi */}
      <circle cx="-11" cy="4" r="3.5" fill="#F87171" opacity="0.32" />
      <circle cx="11" cy="4" r="3.5" fill="#F87171" opacity="0.32" />
      {s.bindi && <circle cx="0" cy="-10" r="2" fill="#DC2626" />}
      {/* Mustache */}
      {s.beard && <path d="M-9 6 Q-4 2 0 5 Q4 2 9 6" stroke={s.hair} strokeWidth="2.8" strokeLinecap="round" fill="none" />}
      {/* Warm smile */}
      <path d="M-6.5 8 Q0 14 6.5 8" stroke="#7C2D12" strokeWidth="2.4" strokeLinecap="round" fill="none" />
    </motion.g>
  );
}

/* Draped Royal Table 7 */
function HeroTable7({ qrHighlight = false, badge = 'TABLE 7', badgeColor = '#FBBF24' }) {
  return (
    <g transform="translate(320, 212)">
      {/* Wooden Chairs */}
      <rect x="-152" y="-12" width="16" height="62" rx="6" fill="#4A1A0D" stroke="#B45309" strokeWidth="2" />
      <rect x="136" y="-12" width="16" height="62" rx="6" fill="#4A1A0D" stroke="#B45309" strokeWidth="2" />
      {/* Table shadow */}
      <ellipse cx="0" cy="64" rx="112" ry="12" fill="#240803" opacity="0.55" />
      {/* Table pedestal */}
      <rect x="-14" y="18" width="28" height="44" rx="6" fill="#4A1A0D" />
      <rect x="-46" y="56" width="92" height="10" rx="5" fill="#78350F" />
      {/* Draped Ivory & Saffron Linen Cloth */}
      <path d="M-108 -6 H108 L114 34 H-114 Z" fill="#FFF8EB" stroke="#F59E0B" strokeWidth="2" />
      <path d="M-108 -6 H108 L104 8 H-104 Z" fill="#FDE68A" />
      <path d="M-32 -6 H32 L36 38 L0 48 L-36 38 Z" fill="#EA580C" />
      {/* Table QR Stand */}
      <motion.g transform="translate(0, -34)" animate={qrHighlight ? { scale: [1, 1.14, 1] } : {}} transition={{ duration: 1.2, repeat: Infinity }}>
        <rect x="-16" y="0" width="32" height="30" rx="5" fill="#FFFFFF" stroke={qrHighlight ? '#34D399' : '#7C2D12'} strokeWidth="2.5" />
        <rect x="-10" y="6" width="8" height="8" fill="#431407" />
        <rect x="2" y="6" width="8" height="8" fill="#431407" />
        <rect x="-10" y="17" width="8" height="6" fill="#431407" />
        <rect x="3" y="17" width="6" height="6" fill="#EA580C" />
      </motion.g>
      {/* Status Pill */}
      <rect x="-40" y="14" width="80" height="20" rx="10" fill={badgeColor} stroke="#FFFFFF" strokeWidth="1.5" />
      <text x="0" y="27.5" textAnchor="middle" fontSize="10" fontWeight="900" fill="#1F2937">{badge}</text>
    </g>
  );
}

function CinematicScene({ id }) {
  const isKitchen = id === 'kitchen' || id === 'cooking';

  return (
    <svg viewBox="0 0 640 340" className="w-full h-full block" role="img" aria-label={id}>
      {isKitchen ? <OpenKitchenBackdrop /> : <DiningHallBackdrop />}

      {/* SCENE 1: Couple/Family Arrives & Sits */}
      {id === 'arrive' && (
        <g>
          <HeroTable7 badge="TABLE 7" badgeColor="#FDE68A" />
          <motion.g initial={{ x: -110, opacity: 0 }} animate={{ x: 0, opacity: 1 }} transition={{ type: 'spring', stiffness: 65, damping: 14 }}>
            <MovieCharacter x={196} y={176} role="father" />
            <MovieCharacter x={128} y={204} role="kid" scale={0.72} />
          </motion.g>
          <motion.g initial={{ x: 110, opacity: 0 }} animate={{ x: 0, opacity: 1 }} transition={{ type: 'spring', stiffness: 65, damping: 14, delay: 0.1 }}>
            <MovieCharacter x={444} y={176} role="mother" wave />
          </motion.g>
          <motion.g initial={{ scale: 0, y: -10 }} animate={{ scale: 1, y: 0 }} transition={{ delay: 0.45, type: 'spring' }}>
            <rect x="220" y="64" width="200" height="32" rx="16" fill="#065F46" stroke="#FDE047" strokeWidth="2.5" />
            <text x="320" y="84" textAnchor="middle" fontSize="12" fontWeight="800" fill="#FFFBEB">“Namaste! Welcome to Table 7”</text>
          </motion.g>
        </g>
      )}

      {/* SCENE 2: Scanning Table QR */}
      {id === 'scan' && (
        <g>
          <HeroTable7 qrHighlight badge="SCANNING" badgeColor="#34D399" />
          <MovieCharacter x={196} y={176} role="father" />
          <MovieCharacter x={444} y={176} role="mother" />
          <motion.g initial={{ y: -28, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ duration: 0.5 }} transform="translate(320, 114)">
            <polygon points="-24,36 24,36 46,84 -46,84" fill="#34D399" opacity="0.28" />
            <rect x="-28" y="-44" width="56" height="82" rx="11" fill="#1E1B18" stroke="#FBBF24" strokeWidth="3" />
            <rect x="-22" y="-36" width="44" height="62" rx="6" fill="#FFFDF8" />
            <rect x="-12" y="-18" width="24" height="24" rx="3" fill="#431407" opacity="0.12" stroke="#10B981" strokeWidth="2" />
            <motion.rect x="-20" width="40" height="4" rx="2" fill="#10B981" animate={{ y: [-30, 18, -30] }} transition={{ duration: 1.4, repeat: Infinity, ease: 'easeInOut' }} />
          </motion.g>
          <motion.circle cx="320" cy="194" r="28" stroke="#34D399" strokeWidth="3.5" fill="none" animate={{ scale: [0.6, 1.5], opacity: [1, 0] }} transition={{ duration: 1.4, repeat: Infinity }} />
        </g>
      )}

      {/* SCENE 3: Browsing & Ordering Dishes */}
      {id === 'order' && (
        <g>
          <HeroTable7 badge="ORDERING" badgeColor="#FB923C" />
          <MovieCharacter x={196} y={176} role="father" />
          <MovieCharacter x={444} y={176} role="mother" wave />
          {[
            { x: 222, y: 108, txt: '★ Paneer Tikka', c: '#F59E0B', d: 0 },
            { x: 320, y: 78, txt: '🔥 Dum Biryani', c: '#EA580C', d: 0.2 },
            { x: 418, y: 108, txt: 'Mango Lassi', c: '#0F766E', d: 0.4 },
          ].map((p) => (
            <motion.g key={p.txt} animate={{ y: [0, -10, 0] }} transition={{ duration: 2, delay: p.d, repeat: Infinity }}>
              <rect x={p.x - 46} y={p.y - 16} width="92" height="30" rx="12" fill={p.c} stroke="#FFFFFF" strokeWidth="2.5" />
              <text x={p.x} y={p.y + 3} textAnchor="middle" fontSize="10.5" fontWeight="800" fill="#FFFFFF">{p.txt}</text>
            </motion.g>
          ))}
          <motion.g animate={{ scale: [1, 1.08, 1] }} transition={{ duration: 1.1, repeat: Infinity }}>
            <rect x="252" y="130" width="136" height="32" rx="16" fill="#065F46" stroke="#FDE047" strokeWidth="2.5" />
            <text x="320" y="150" textAnchor="middle" fontSize="11.5" fontWeight="800" fill="#FFFBEB">Order Placed! (3) →</text>
          </motion.g>
        </g>
      )}

      {/* SCENE 4: Ticket Flies Live into Brick Open Kitchen */}
      {id === 'kitchen' && (
        <g>
          {/* Guest Phone on left counter */}
          <g transform="translate(115, 190)">
            <rect x="-28" y="-48" width="56" height="90" rx="10" fill="#1E1B18" stroke="#FBBF24" strokeWidth="2.5" />
            <rect x="-22" y="-40" width="44" height="68" rx="5" fill="#FFF8EB" />
            <text x="0" y="-8" textAnchor="middle" fontSize="10" fontWeight="900" fill="#EA580C">ORD</text>
            <text x="0" y="6" textAnchor="middle" fontSize="10" fontWeight="900" fill="#431407">#4821</text>
          </g>
          {/* Arcing signal trail */}
          <path d="M148 158 Q320 42 465 152" stroke="#FDE047" strokeWidth="4" strokeDasharray="10 8" fill="none" />
          <motion.circle r="15" fill="#F97316" stroke="#FFFFFF" strokeWidth="3.5" animate={{ cx: [148, 320, 465], cy: [158, 72, 152] }} transition={{ duration: 1.6, repeat: Infinity, ease: 'easeInOut' }} />
          <text x="320" y="54" textAnchor="middle" fontSize="12" fontWeight="900" fill="#FEF08A">⚡ Live Socket.IO Ticket!</text>
          {/* Chef waving happily next to KDS */}
          <MovieCharacter x={378} y={168} role="chef" scale={0.95} wave />
          <g transform="translate(508, 178)">
            <rect x="-54" y="-50" width="108" height="78" rx="12" fill="#0F172A" stroke="#38BDF8" strokeWidth="3" />
            <rect x="-46" y="-40" width="92" height="16" rx="5" fill="#EA580C" />
            <text x="0" y="-28.5" textAnchor="middle" fontSize="9.5" fontWeight="900" fill="#FFFFFF">NEW · TABLE 7</text>
            <rect x="-44" y="-17" width="66" height="7" rx="3" fill="#FDE68A" />
            <rect x="-44" y="-4" width="80" height="7" rx="3" fill="#6EE7B7" />
            <rect x="-44" y="9" width="54" height="7" rx="3" fill="#E2E8F0" />
          </g>
        </g>
      )}

      {/* SCENE 5: Chef Cooking Live Over Flames with Rising Steam */}
      {id === 'cooking' && (
        <g>
          <MovieCharacter x={200} y={164} role="chef" />
          {/* Wooden ladle stirring */}
          <motion.rect x="285" y="128" width="8" height="60" rx="4" fill="#D97706" animate={{ rotate: [-18, 18, -18] }} transition={{ duration: 1.2, repeat: Infinity }} style={{ transformOrigin: '310px 180px' }} />
          {/* Roaring burner flames */}
          {[274, 298, 320, 342, 366].map((fx, i) => (
            <motion.ellipse key={fx} cx={fx} cy="214" rx="16" ry="22" fill={i % 2 === 0 ? '#F97316' : '#FDE047'} animate={{ ry: [18, 34, 20], opacity: [0.85, 1, 0.85] }} transition={{ duration: 0.65 + i * 0.08, repeat: Infinity }} />
          ))}
          {/* Steaming Copper Handi */}
          <path d="M244 166 H396 C396 212 364 224 320 224 C276 224 244 212 244 166 Z" fill="#C2410C" stroke="#FBBF24" strokeWidth="4" />
          <ellipse cx="320" cy="166" rx="76" ry="13" fill="#FEF08A" stroke="#B45309" strokeWidth="3" />
          {/* Volumetric Steam Plumes */}
          {[284, 320, 356].map((sx, i) => (
            <motion.circle key={sx} cx={sx} r="22" fill="#FFFFFF" animate={{ cy: [148, 52], opacity: [0.68, 0], r: [16, 36] }} transition={{ duration: 1.9, delay: i * 0.45, repeat: Infinity }} />
          ))}
          {/* KDS Timer Ring */}
          <g transform="translate(492, 138)">
            <circle r="40" fill="#065F46" stroke="#FDE047" strokeWidth="5" />
            <text x="0" y="2" textAnchor="middle" fontSize="16" fontWeight="900" fill="#FFFFFF">12:00</text>
            <text x="0" y="18" textAnchor="middle" fontSize="9" fontWeight="800" fill="#FDE047">COOKING</text>
          </g>
        </g>
      )}

      {/* SCENE 6: Waiter Glides In Serving Hot Cloche */}
      {id === 'serve' && (
        <g>
          <HeroTable7 badge="SERVED HOT" badgeColor="#FDE047" />
          <MovieCharacter x={196} y={176} role="father" wave />
          <MovieCharacter x={444} y={176} role="mother" />
          <motion.g animate={{ x: [-120, 0, 0] }} transition={{ duration: 2.3, repeat: Infinity, repeatDelay: 0.7 }}>
            <MovieCharacter x={320} y={128} role="waiter" scale={0.86} />
            <rect x="280" y="164" width="80" height="8" rx="4" fill="#E2E8F0" stroke="#64748B" strokeWidth="1.5" />
            <path d="M288 164 C288 134 352 134 352 164 Z" fill="#F8FAFC" stroke="#94A3B8" strokeWidth="2" />
            <circle cx="320" cy="136" r="5" fill="#F59E0B" />
            <motion.circle cx="320" r="12" fill="#FFFFFF" animate={{ cy: [128, 76], opacity: [0.7, 0] }} transition={{ duration: 1.5, repeat: Infinity }} />
          </motion.g>
        </g>
      )}

      {/* SCENE 7: Split Bill, POS Receipt & UPI Payment */}
      {id === 'pay' && (
        <g>
          <HeroTable7 badge="PAID · UPI" badgeColor="#A78BFA" />
          <MovieCharacter x={196} y={176} role="father" />
          <MovieCharacter x={444} y={176} role="mother" />
          <motion.g initial={{ y: -32, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ duration: 0.6 }} transform="translate(268, 62)">
            <rect x="0" y="0" width="104" height="114" rx="12" fill="#FFFDF8" stroke="#F59E0B" strokeWidth="3" />
            <rect x="16" y="16" width="72" height="9" rx="4" fill="#065F46" />
            <rect x="16" y="34" width="52" height="6" rx="3" fill="#CBD5E1" />
            <rect x="16" y="48" width="66" height="6" rx="3" fill="#CBD5E1" />
            <rect x="16" y="62" width="48" height="6" rx="3" fill="#CBD5E1" />
            <rect x="16" y="78" width="72" height="20" rx="8" fill="#FDE68A" />
            <text x="52" y="92" textAnchor="middle" fontSize="11" fontWeight="900" fill="#431407">₹1,280 ✓</text>
          </motion.g>
          <motion.circle cx="394" cy="96" r="20" fill="#10B981" stroke="#FFFFFF" strokeWidth="3" animate={{ scale: [0.85, 1.15, 1] }} transition={{ duration: 1.2, repeat: Infinity }} />
          <text x="394" y="102" textAnchor="middle" fontSize="20" fontWeight="900" fill="#FFFFFF">✓</text>
        </g>
      )}

      {/* SCENE 8: Happy Family Waves & Table Freed */}
      {id === 'closed' && (
        <g>
          <HeroTable7 badge="FREE ✓" badgeColor="#4ADE80" />
          <motion.g animate={{ y: [0, -8, 0] }} transition={{ duration: 1.9, repeat: Infinity }}>
            <MovieCharacter x={148} y={176} role="father" wave />
            <MovieCharacter x={492} y={176} role="mother" wave />
            <MovieCharacter x={92} y={204} role="kid" scale={0.72} wave />
          </motion.g>
          <motion.g initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: 'spring', stiffness: 120 }}>
            <rect x="200" y="62" width="240" height="44" rx="22" fill="#059669" stroke="#FDE047" strokeWidth="3" />
            <text x="320" y="89" textAnchor="middle" fontSize="13.5" fontWeight="900" fill="#FFFFFF">GST Invoice Sent · Table Ready! 🎉</text>
          </motion.g>
        </g>
      )}
    </svg>
  );
}

export function OrderJourneyTheater() {
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(true);

  useEffect(() => {
    if (!playing) return;
    const t = setInterval(() => setIndex((i) => (i + 1) % SCENES.length), 3600);
    return () => clearInterval(t);
  }, [playing]);

  const current = SCENES[index];
  const progressPct = ((index + 1) / SCENES.length) * 100;

  return (
    <div className="space-y-6">
      {/* Cinematic Animated Theater Frame */}
      <div className="mx-auto max-w-4xl rounded-[2.5rem] border-2 border-amber-300/60 bg-gradient-to-b from-[#431407]/70 to-[#270A05]/85 p-3 sm:p-5 shadow-[0_36px_80px_-16px_rgba(4,47,36,0.75)] backdrop-blur-xl">
        {/* Top Movie Bar */}
        <div className="flex flex-wrap items-center justify-between gap-2.5 mb-3 px-2">
          <div className="flex items-center gap-2.5">
            <span style={{ background: current.accent }} className="inline-flex h-8 w-8 items-center justify-center rounded-xl text-[#3B140A] font-mono text-xs font-extrabold shadow">
              {current.step}
            </span>
            <div>
              <p className="text-[10px] font-bold uppercase tracking-widest text-amber-200/80 leading-none">{current.badge}</p>
              <h3 className="font-poster text-xl sm:text-2xl uppercase font-bold leading-tight text-white">{current.title}</h3>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            <button onClick={() => setPlaying(!playing)} aria-label={playing ? 'Pause' : 'Play'} className="rounded-xl bg-amber-300/20 border border-amber-200/30 p-2 text-amber-100 hover:bg-amber-300/35 transition">
              {playing ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
            </button>
            <button onClick={() => setIndex((i) => (i - 1 + SCENES.length) % SCENES.length)} aria-label="Previous" className="rounded-xl bg-white/15 p-2 text-white hover:bg-white/25 transition">
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button onClick={() => setIndex((i) => (i + 1) % SCENES.length)} aria-label="Next" className="rounded-xl bg-white/15 p-2 text-white hover:bg-white/25 transition">
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Full-Bleed Animated Movie Viewport */}
        <div className="overflow-hidden rounded-[2rem] border-2 border-amber-300/40 bg-[#3B1410] shadow-inner">
          <AnimatePresence mode="wait">
            <motion.div
              key={current.id}
              initial={{ opacity: 0, scale: 1.04 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.97 }}
              transition={{ duration: 0.42, ease: 'easeOut' }}
            >
              <CinematicScene id={current.id} />
            </motion.div>
          </AnimatePresence>
        </div>

        {/* Movie Subtitle Caption Strip */}
        <p className="mt-4 text-center text-sm sm:text-base font-semibold text-amber-50 px-2">
          {current.subtitle}
        </p>

        {/* Glowing Progress Scrubber */}
        <div className="mt-3.5 h-2 w-full rounded-full bg-white/15 overflow-hidden">
          <motion.div
            className="h-full rounded-full bg-gradient-to-r from-amber-300 via-orange-400 to-emerald-400"
            animate={{ width: `${progressPct}%` }}
            transition={{ duration: 0.45 }}
          />
        </div>
      </div>

      {/* 8-Scene Interactive Chapter Buttons */}
      <div className="mx-auto max-w-5xl grid grid-cols-4 sm:grid-cols-8 gap-2.5">
        {SCENES.map((s, idx) => {
          const active = idx === index;
          const done = idx < index;
          const Icon = s.icon;
          return (
            <button
              key={s.id}
              onClick={() => { setIndex(idx); setPlaying(false); }}
              className={`flex flex-col items-center gap-1.5 rounded-2xl border p-2.5 transition-all duration-200 ${
                active
                  ? 'border-amber-200 bg-gradient-to-b from-amber-300 to-amber-500 text-[#431407] -translate-y-1.5 shadow-xl'
                  : done
                  ? 'border-emerald-300/60 bg-white/20 text-white'
                  : 'border-white/20 bg-white/10 text-emerald-100 hover:bg-white/20'
              }`}
            >
              <Icon className="h-5 w-5" />
              <span className="text-[10px] font-extrabold leading-tight text-center">{s.title.split(' ')[0]}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
