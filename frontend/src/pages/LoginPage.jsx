import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { toast } from 'sonner';
import { ShieldCheck, ArrowRight, Eye, EyeOff, ArrowLeft, QrCode, Sparkles } from 'lucide-react';
import { BrandLogo } from '../components/SharedUI';
import { Tilt3D } from '../components/Tilt3D';
import { SeoHead } from '../components/SeoHead';
import { useAuth } from '../context/AuthContext';
import { getHomePathForUser } from '../lib/format';

export default function LoginPage({ mode = 'universal' }) {
  const { slug } = useParams();
  const navigate = useNavigate();
  const { login } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const data = await login({ email, password, hotelSlug: mode === 'hotel' ? slug : null });
      toast.success(`Welcome back, ${data.user.name}!`);
      navigate(getHomePathForUser(data.user, data.hotel), { replace: true });
    } catch (err) {
      toast.error(err.userMessage || 'Invalid credentials');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen grid grid-cols-1 lg:grid-cols-12 mesh-hero-bg">
      <SeoHead
        title={mode === 'super_admin' ? 'Super Admin Login — Mejwani' : 'Staff Login — Mejwani'}
        noIndex
      />

      {/* Left 3D obsidian visual panel */}
      <div className="relative hidden lg:flex lg:col-span-6 flex-col justify-between bg-charcoal-950 p-12 text-cream-50 overflow-hidden">
        <img
          src="https://images.unsplash.com/photo-1552566626-52f8b828add9?auto=format&fit=crop&w=1200&q=80"
          alt="Fine dining interior"
          className="absolute inset-0 h-full w-full object-cover opacity-30"
        />
        <div className="pointer-events-none absolute -top-24 -right-24 h-80 w-80 rounded-full bg-saffron-500/30 blur-3xl animate-orb-pulse" />
        <div className="absolute inset-0 bg-gradient-to-t from-charcoal-950 via-charcoal-950/65 to-transparent" />

        <div className="relative z-10">
          <Link to="/"><BrandLogo dark size="lg" /></Link>
        </div>

        <div className="relative z-10 max-w-md space-y-6">
          <Tilt3D maxTilt={8} className="group">
            <div className="rounded-3xl border border-white/15 bg-white/10 backdrop-blur-xl p-6 shadow-3d-dark space-y-3">
              <span className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-saffron-500 to-orange-500 px-3 py-1 text-[11px] font-extrabold text-white shadow-lg">
                <ShieldCheck className="h-3.5 w-3.5" /> Role-Based Secure Access
              </span>
              <h2 className="font-display text-3xl font-extrabold leading-tight">
                {mode === 'super_admin'
                  ? 'Global Multi-Tenant Control Center'
                  : slug
                  ? `Sign in to ${slug.replace(/-/g, ' ')}`
                  : 'Command every shift from one workspace'}
              </h2>
              <p className="text-sm text-cream-200/80 leading-relaxed font-medium">
                Strict tenant isolation keeps every hotel’s menus, printable QR codes, staff, orders & financial reports separated and encrypted.
              </p>
              <div className="flex items-center gap-3 pt-2 text-[11px] font-bold text-saffron-200">
                <span className="inline-flex items-center gap-1"><QrCode className="h-3.5 w-3.5" /> Auto QR Tents</span>
                <span className="inline-flex items-center gap-1"><Sparkles className="h-3.5 w-3.5" /> Live Socket.IO</span>
              </div>
            </div>
          </Tilt3D>
        </div>
      </div>

      {/* Right 3D form card panel */}
      <div className="flex lg:col-span-6 items-center justify-center p-6 sm:p-10">
        <div className="w-full max-w-md">
          <Link to="/" className="inline-flex items-center gap-1.5 text-xs font-bold text-charcoal-700 hover:text-saffron-600 mb-6">
            <ArrowLeft className="h-4 w-4" /> Back to Landing Page
          </Link>

          <div className="lg:hidden mb-6">
            <BrandLogo />
          </div>

          <div className="card-surface p-7 sm:p-8">
            <h1 className="font-display text-3xl font-extrabold text-charcoal-900">
              {mode === 'super_admin' ? 'Super Admin Sign In' : 'Workspace Sign In'}
            </h1>
            <p className="mt-1.5 text-sm font-medium text-charcoal-700">
              Enter your account credentials to open your dashboard.
            </p>

            <form onSubmit={handleSubmit} className="mt-7 space-y-4">
              <div>
                <label className="label-text">Email Address</label>
                <input
                  type="email"
                  required
                  className="input-field"
                  placeholder="admin@royalpalace.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </div>

              <div>
                <label className="label-text">Password</label>
                <div className="relative">
                  <input
                    type={showPw ? 'text' : 'password'}
                    required
                    className="input-field pr-11"
                    placeholder="••••••••"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPw(!showPw)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-charcoal-700/60 hover:text-charcoal-900"
                    aria-label="Toggle password visibility"
                  >
                    {showPw ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              <button type="submit" disabled={loading} className="btn-primary w-full !py-3.5 !text-base">
                {loading ? 'Signing In...' : <>Sign In <ArrowRight className="h-4 w-4" /></>}
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
