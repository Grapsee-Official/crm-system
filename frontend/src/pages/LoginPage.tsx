import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'react-hot-toast';
import { Zap, Eye, EyeOff, FlaskConical } from 'lucide-react';
import { authApi } from '@/utils/api';
import { useAuthStore } from '@/store/authStore';

export default function LoginPage() {
  const navigate = useNavigate();
  const setAuth = useAuthStore(s => s.setAuth);
  const [form, setForm] = useState({ email: '', password: '' });
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);

  const doLogin = async (email: string, password: string) => {
    setLoading(true);
    try {
      const { data } = await authApi.login({ email, password });
      setAuth(data.user, data.token);
      toast.success(`Welcome back, ${data.user.name}!`);
      navigate('/');
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { error?: string } } })?.response?.data?.error || 'Login failed';
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    doLogin(form.email, form.password);
  };

  const handleDemoLogin = (email: string, password: string) => {
    setForm({ email, password });
    doLogin(email, password);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-brand-50 via-white to-indigo-50 flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        {/* Logo */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-12 h-12 bg-brand-600 rounded-xl mb-4 shadow-lg">
            <Zap className="w-6 h-6 text-white" />
          </div>
          <h1 className="text-2xl font-bold text-gray-900">CRM System</h1>
          <p className="text-gray-500 text-sm mt-1">Customer relationship management platform</p>
        </div>

        {/* Demo banner */}
        <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 mb-5 flex items-start gap-3">
          <FlaskConical className="w-5 h-5 text-amber-600 flex-shrink-0 mt-0.5" />
          <div>
            <p className="text-sm font-semibold text-amber-800">Demo Mode Active</p>
            <p className="text-xs text-amber-700 mt-0.5">No database needed. Click a button below to log in instantly with sample data.</p>
          </div>
        </div>

        {/* Quick demo buttons */}
        <div className="grid grid-cols-2 gap-3 mb-5">
          <button
            onClick={() => handleDemoLogin('admin@crm.com', 'admin123')}
            disabled={loading}
            className="flex flex-col items-start p-4 bg-white border-2 border-brand-200 hover:border-brand-500 hover:bg-brand-50 rounded-xl transition-all group disabled:opacity-60"
          >
            <div className="flex items-center gap-2 mb-1">
              <div className="w-6 h-6 bg-brand-600 rounded-full flex items-center justify-center text-white text-xs font-bold">A</div>
              <span className="text-sm font-semibold text-gray-900 group-hover:text-brand-700">Admin</span>
            </div>
            <span className="text-xs text-gray-500">Full access</span>
            <span className="text-xs text-brand-600 font-medium mt-2">→ Login as Admin</span>
          </button>
          <button
            onClick={() => handleDemoLogin('jane@crm.com', 'agent123')}
            disabled={loading}
            className="flex flex-col items-start p-4 bg-white border-2 border-gray-200 hover:border-gray-400 hover:bg-gray-50 rounded-xl transition-all group disabled:opacity-60"
          >
            <div className="flex items-center gap-2 mb-1">
              <div className="w-6 h-6 bg-gray-500 rounded-full flex items-center justify-center text-white text-xs font-bold">J</div>
              <span className="text-sm font-semibold text-gray-900">Agent</span>
            </div>
            <span className="text-xs text-gray-500">Standard access</span>
            <span className="text-xs text-gray-600 font-medium mt-2">→ Login as Agent</span>
          </button>
        </div>

        {/* Divider */}
        <div className="relative my-5">
          <div className="absolute inset-0 flex items-center"><div className="w-full border-t border-gray-200" /></div>
          <div className="relative flex justify-center"><span className="bg-gray-50 px-3 text-xs text-gray-400">or sign in manually</span></div>
        </div>

        <div className="card p-6">
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">Email address</label>
              <input
                type="email"
                required
                className="input"
                value={form.email}
                onChange={e => setForm({ ...form, email: e.target.value })}
                placeholder="you@company.com"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">Password</label>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  className="input pr-10"
                  value={form.password}
                  onChange={e => setForm({ ...form, password: e.target.value })}
                  placeholder="Enter your password"
                />
                <button type="button" className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600" onClick={() => setShowPassword(!showPassword)}>
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>
            <button type="submit" className="btn-primary w-full justify-center py-2.5" disabled={loading}>
              {loading ? 'Signing in...' : 'Sign in'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
