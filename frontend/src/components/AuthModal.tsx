import { useState } from 'react';
import { Flame, Lock, Mail, Phone, User as UserIcon, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext.tsx';

interface AuthModalProps {
  open: boolean;
  fullScreen?: boolean;
  onClose: () => void;
  onSuccess?: (message: string) => void;
}

export function AuthModal({ open, fullScreen = false, onClose, onSuccess }: AuthModalProps) {
  const { login, register } = useAuth();
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [fullName, setFullName] = useState('');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (!open) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      if (mode === 'login') {
        const user = await login(phoneNumber, password);
        onSuccess?.(`Selamat datang kembali, ${user.full_name}.`);
      } else {
        const user = await register({
          full_name: fullName,
          phone_number: phoneNumber,
          email: email.trim() || undefined,
          password,
        });
        onSuccess?.(`Akun ${user.full_name} berhasil dibuat.`);
      }
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memproses autentikasi.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className={`fixed inset-0 z-50 flex justify-center p-4 ${
        fullScreen
          ? 'items-start overflow-y-auto bg-[#FFFBEB] sm:items-center'
          : 'items-center bg-black/45 backdrop-blur-[2px]'
      }`}
    >
      <div className="w-full max-w-md bg-white rounded-2xl border border-[#FED7AA] shadow-xl overflow-hidden">
        <div className="px-6 py-4 bg-[#FFF7ED] border-b border-[#FED7AA] flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <span className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-[#F97316] text-white">
              <Flame className="w-4 h-4" />
            </span>
            <div>
              <h2 className="font-display text-base font-bold text-[#1F2937]">
                {mode === 'login' ? 'Masuk ke SELBOC' : 'Daftar Akun Baru'}
              </h2>
              <p className="text-xs text-[#6B7280]">Masuk sebagai pengguna atau admin dengan nomor HP terdaftar</p>
            </div>
          </div>
          {!fullScreen && (
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-lg text-[#6B7280] hover:bg-white cursor-pointer"
              aria-label="Tutup modal login"
            >
              <X className="w-5 h-5" />
            </button>
          )}
        </div>

        <div className="p-6 space-y-5">
          {/* Segmented Mode Switch */}
          <div className="grid grid-cols-2 p-1 bg-[#FEF3C7] rounded-xl">
            <button
              type="button"
              onClick={() => {
                setMode('login');
                setError('');
              }}
              className={`py-2 text-xs font-semibold rounded-lg transition-colors cursor-pointer ${
                mode === 'login' ? 'bg-white text-[#EA580C] shadow-sm' : 'text-[#4B5563]'
              }`}
            >
              Masuk
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('register');
                setError('');
              }}
              className={`py-2 text-xs font-semibold rounded-lg transition-colors cursor-pointer ${
                mode === 'register' ? 'bg-white text-[#EA580C] shadow-sm' : 'text-[#4B5563]'
              }`}
            >
              Daftar Akun
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === 'register' && (
              <div>
                <label className="block text-xs font-semibold text-[#1F2937] mb-1">
                  Nama Lengkap <span className="text-[#DC2626]">*</span>
                </label>
                <div className="relative">
                  <UserIcon className="w-4 h-4 text-[#9CA3AF] absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Contoh: Ika Rahmalia"
                    className="w-full pl-9 pr-3 py-2.5 text-sm rounded-lg border border-[#FDE68A] bg-[#FFFBEB] focus:bg-white focus:outline-none focus:border-[#F97316]"
                  />
                </div>
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold text-[#1F2937] mb-1">
                Nomor HP <span className="text-[#DC2626]">*</span>
              </label>
              <div className="relative">
                <Phone className="w-4 h-4 text-[#9CA3AF] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="tel"
                  required
                  value={phoneNumber}
                  onChange={(e) => setPhoneNumber(e.target.value)}
                  placeholder="0812xxxxxxxx"
                  className="w-full pl-9 pr-3 py-2.5 text-sm font-mono-num rounded-lg border border-[#FDE68A] bg-[#FFFBEB] focus:bg-white focus:outline-none focus:border-[#F97316]"
                />
              </div>
            </div>

            {mode === 'register' && (
              <div>
                <label className="block text-xs font-semibold text-[#1F2937] mb-1">
                  Email <span className="text-[#6B7280] font-normal">(Opsional)</span>
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-[#9CA3AF] absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="nama@email.com (boleh dikosongkan)"
                    className="w-full pl-9 pr-3 py-2.5 text-sm rounded-lg border border-[#FDE68A] bg-[#FFFBEB] focus:bg-white focus:outline-none focus:border-[#F97316]"
                  />
                </div>
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold text-[#1F2937] mb-1">
                Password <span className="text-[#DC2626]">*</span>
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-[#9CA3AF] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="password"
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Minimal 6 karakter"
                  className="w-full pl-9 pr-3 py-2.5 text-sm rounded-lg border border-[#FDE68A] bg-[#FFFBEB] focus:bg-white focus:outline-none focus:border-[#F97316]"
                />
              </div>
            </div>

            {error && (
              <div className="p-3 rounded-lg bg-[#FEF2F2] border border-[#FECACA] text-xs text-[#DC2626]">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-2.5 text-sm font-semibold text-white bg-[#F97316] hover:bg-[#EA580C] disabled:opacity-60 rounded-lg transition-colors cursor-pointer"
            >
              {submitting ? 'Memproses...' : mode === 'login' ? 'Masuk Sekarang' : 'Buat Akun SELBOC'}
            </button>
          </form>

        </div>
      </div>
    </div>
  );
}
