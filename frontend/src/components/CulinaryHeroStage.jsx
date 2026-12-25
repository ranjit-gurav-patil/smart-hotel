import { useMemo } from 'react';
import { Award, Flame } from 'lucide-react';
import { Tilt3D } from './Tilt3D';

// High-definition appetizing hero dish (still, grounded, steaming hot!)
const HERO_HD_DISH =
  'https://images.unsplash.com/photo-1563379091339-03b21ab4a4f8?auto=format&fit=crop&w=1200&q=90';

/**
 * Rich editorial food-banner centerpiece inspired by bold Indian restaurant posters:
 * - Still, grounded HD clay-handi style platter on warm wooden shelf glow
 * - Soft luminous golden sunburst behind the dish
 * - Realistic rising hot cooking smoke/steam straight off the dish surface
 * - Crisp floating mint/basil leaves & warm spice spark dots
 * - Bold round "0% Commission" poster sticker seal
 */
export function CulinaryHeroStage() {
  const steamWisps = useMemo(
    () => [
      { id: 0, left: '26%', delay: '0s', duration: '4.0s', width: 108, height: 190 },
      { id: 1, left: '38%', delay: '0.8s', duration: '4.6s', width: 140, height: 235 },
      { id: 2, left: '49%', delay: '1.6s', duration: '4.2s', width: 128, height: 215 },
      { id: 3, left: '60%', delay: '2.4s', duration: '4.9s', width: 100, height: 180 },
      { id: 4, left: '33%', delay: '2.9s', duration: '4.5s', width: 118, height: 205 },
      { id: 5, left: '45%', delay: '0.4s', duration: '5.1s', width: 148, height: 245 },
    ],
    []
  );

  return (
    <Tilt3D maxTilt={6} glare={false} className="relative mx-auto w-full max-w-[560px] select-none">
      <div className="relative h-[430px] sm:h-[500px] flex items-center justify-center preserve-3d">
        {/* Blazing golden spotlight halo behind the platter */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute h-[370px] w-[370px] sm:h-[440px] sm:w-[440px] rounded-full bg-gradient-to-tr from-amber-400/55 via-yellow-200/35 to-orange-400/40 blur-3xl animate-orb-pulse"
        />

        {/* Crisp concentric banner rings */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute h-[340px] w-[340px] sm:h-[405px] sm:w-[405px] rounded-full border-2 border-amber-200/45"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute h-[375px] w-[375px] sm:h-[445px] sm:w-[445px] rounded-full border border-dashed border-amber-100/35"
        />

        {/* Decorative fresh green mint leaves floating symmetrically around platter */}
        <svg
          aria-hidden="true"
          viewBox="0 0 60 36"
          style={{ '--leaf-rot': '-24deg' }}
          className="mint-leaf pointer-events-none absolute left-3 sm:left-6 top-16 z-30 h-9 w-14 drop-shadow-lg"
        >
          <path d="M4 32 C10 6 36 2 56 6 C46 28 24 36 4 32 Z" fill="#16A34A" />
          <path d="M4 32 C22 20 38 14 54 7" stroke="#DCFCE7" strokeWidth="1.6" fill="none" opacity="0.7" />
        </svg>
        <svg
          aria-hidden="true"
          viewBox="0 0 60 36"
          style={{ '--leaf-rot': '145deg', animationDelay: '1.1s' }}
          className="mint-leaf pointer-events-none absolute right-2 sm:right-5 top-20 z-30 h-8 w-12 drop-shadow-lg"
        >
          <path d="M4 32 C10 6 36 2 56 6 C46 28 24 36 4 32 Z" fill="#15803D" />
          <path d="M4 32 C22 20 38 14 54 7" stroke="#BBF7D0" strokeWidth="1.6" fill="none" opacity="0.65" />
        </svg>
        <svg
          aria-hidden="true"
          viewBox="0 0 60 36"
          style={{ '--leaf-rot': '28deg', animationDelay: '2s' }}
          className="mint-leaf pointer-events-none absolute left-8 bottom-14 z-30 h-7 w-11 drop-shadow-lg hidden sm:block"
        >
          <path d="M4 32 C10 6 36 2 56 6 C46 28 24 36 4 32 Z" fill="#22C55E" />
        </svg>

        {/* Warm subtle red chili / saffron spice sparkles */}
        <span aria-hidden="true" className="pointer-events-none absolute top-10 left-20 h-3 w-3 rounded-full bg-amber-300 shadow-[0_0_12px_#FCD34D]" />
        <span aria-hidden="true" className="pointer-events-none absolute bottom-20 right-10 h-2.5 w-2.5 rounded-full bg-yellow-200 shadow-[0_0_12px_#FEF08A]" />
        <span aria-hidden="true" className="pointer-events-none absolute top-32 right-4 h-3 w-3 rounded-full bg-orange-300" />

        {/* REALISTIC RISING HOT COOKING SMOKE / STEAM emerging FROM the dish */}
        <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 -top-6 bottom-36 z-30 overflow-visible">
          {steamWisps.map((s) => (
            <span
              key={s.id}
              className="steam-wisp"
              style={{
                left: s.left,
                width: `${s.width}px`,
                height: `${s.height}px`,
                animationDelay: s.delay,
                animationDuration: s.duration,
              }}
            />
          ))}
        </div>

        {/* STILL, GROUNDED, MASSIVE HD FOOD PLATTER */}
        <div className="relative z-20 flex flex-col items-center">
          <div className="relative h-[290px] w-[290px] sm:h-[365px] sm:w-[365px] rounded-full p-3 bg-gradient-to-br from-yellow-200 via-amber-500 to-orange-800 shadow-[0_36px_70px_-10px_rgba(67,20,7,0.72),0_12px_0_0_rgba(124,45,18,0.8),inset_0_4px_12px_rgba(255,255,255,0.75)]">
            <div className="relative h-full w-full rounded-full p-2 bg-[#FFF8EB] overflow-hidden shadow-inner">
              <img
                src={HERO_HD_DISH}
                alt="Steaming royal hot biryani dish showcased with Mejwani digital ordering"
                className="h-full w-full rounded-full object-cover shadow-lg transition-transform duration-700 hover:scale-105"
                loading="eager"
              />
              <div className="pointer-events-none absolute inset-0 rounded-full ring-2 ring-inset ring-white/55 bg-gradient-to-t from-amber-600/20 via-transparent to-white/25" />
            </div>
          </div>
          {/* Soft realistic bowl contact shadow on tabletop */}
          <div className="-mt-4 h-7 w-[250px] sm:w-[320px] rounded-full bg-[#3D1206]/65 blur-md" />
        </div>

        {/* BOLD EDITORIAL STICKER SEAL (like "only 120/-" / "50% OFF" on rich food banners!) */}
        <div
          style={{ transform: 'translateZ(68px) rotate(-10deg)' }}
          className="absolute -left-2 sm:-left-6 bottom-12 z-40 flex h-24 w-24 sm:h-28 sm:w-28 flex-col items-center justify-center rounded-full border-[4px] border-white bg-gradient-to-br from-amber-300 via-amber-500 to-orange-600 text-[#431407] shadow-[0_18px_36px_-8px_rgba(67,20,7,0.65)] animate-float"
        >
          <span className="font-script text-sm leading-none text-[#6D1214]">Only</span>
          <span className="font-poster text-2xl sm:text-3xl font-bold leading-none tracking-tight">₹1,499</span>
          <span className="text-[9px] font-extrabold uppercase tracking-wider">/month</span>
        </div>

        {/* Top-right Poster Ribbon Badge */}
        <div
          style={{ transform: 'translateZ(60px) rotate(6deg)' }}
          className="absolute right-0 sm:-right-4 top-8 z-40 rounded-2xl border-2 border-amber-200 bg-gradient-to-r from-[#15803D] to-[#16A34A] px-4 py-2 text-white shadow-[0_14px_30px_-8px_rgba(20,83,45,0.65)] animate-float-slow"
        >
          <p className="text-[10px] font-bold uppercase tracking-widest opacity-90 flex items-center gap-1">
            <Award className="h-3 w-3 text-amber-200" /> Dine-In Commission
          </p>
          <p className="font-poster text-xl font-bold leading-none mt-0.5">0% EXTRA FEES</p>
        </div>

        {/* Bottom-right Live Order Pill */}
        <div
          style={{ transform: 'translateZ(56px)' }}
          className="hidden sm:flex absolute -right-4 bottom-10 z-40 items-center gap-2 rounded-2xl border-2 border-amber-200/80 bg-[#FFFDF8] px-3.5 py-2.5 text-[#431407] shadow-[0_18px_38px_-10px_rgba(67,20,7,0.55)]"
        >
          <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-gradient-to-br from-orange-500 to-red-600 text-white">
            <Flame className="h-4 w-4" />
          </span>
          <div>
            <p className="text-[9px] font-extrabold uppercase tracking-wider text-[#9A3412]">Live Table 7</p>
            <p className="font-display text-xs font-extrabold">QR Menu + KDS</p>
          </div>
        </div>
      </div>
    </Tilt3D>
  );
}
