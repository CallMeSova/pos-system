'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { authService } from '../../services/auth.service';
import { Utensils, User, Lock, Loader2, AlertCircle } from 'lucide-react';

export default function LoginPage() {
  const router = useRouter();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!username || !password) {
      setError('กรุณากรอกชื่อผู้ใช้งานและรหัสผ่าน');
      return;
    }

    setLoading(true);
    setError('');

    try {
      const response = await authService.login(username, password);
      if (response.success) {
        const user = response.data.user;
        if (user.role === 'chef') {
          router.push('/kitchen');
        } else if (user.role === 'waiter') {
          router.push('/waiter');
        } else {
          router.push('/pos');
        }
      } else {
        setError(response.message || 'ชื่อผู้ใช้งานหรือรหัสผ่านไม่ถูกต้อง');
      }
    } catch (err: any) {
      console.error(err);
      setError(
        err.response?.data?.message ||
        'เกิดข้อผิดพลาดในการเชื่อมต่อ กรุณาลองใหม่อีกครั้ง'
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] flex flex-col items-center justify-center px-4 py-8">

      {/* Logo mark */}
      <div className="mb-6 flex flex-col items-center">
        <div className="w-16 h-16 bg-[#F97316] text-white rounded-2xl flex items-center justify-center shadow-lg mb-4">
          <Utensils className="w-8 h-8" />
        </div>
        <h1 className="text-2xl font-extrabold text-[#0F172A] tracking-tight">
          เข้าสู่ระบบ
        </h1>
        <p className="text-sm text-[#475569] mt-1">Restaurant POS System</p>
      </div>

      {/* Card */}
      <div className="w-full max-w-sm bg-white border border-[#E2E8F0] rounded-2xl shadow-sm p-6">

        {/* Error alert */}
        {error && (
          <div
            id="login-error"
            className="flex items-start gap-2.5 p-3 bg-[#FEF2F2] border border-[#FCA5A5] rounded-xl mb-5 text-sm text-[#991B1B]"
          >
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">

          {/* Username */}
          <div>
            <label
              htmlFor="login-username"
              className="block text-sm font-semibold text-[#0F172A] mb-1.5"
            >
              ชื่อผู้ใช้งาน
            </label>
            <div className="relative">
              <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center text-[#94A3B8] pointer-events-none">
                <User className="w-4.5 h-4.5" />
              </span>
              <input
                id="login-username"
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="ระบุชื่อผู้ใช้งาน"
                disabled={loading}
                autoComplete="username"
                className="input-field pl-10"
              />
            </div>
          </div>

          {/* Password */}
          <div>
            <label
              htmlFor="login-password"
              className="block text-sm font-semibold text-[#0F172A] mb-1.5"
            >
              รหัสผ่าน
            </label>
            <div className="relative">
              <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center text-[#94A3B8] pointer-events-none">
                <Lock className="w-4.5 h-4.5" />
              </span>
              <input
                id="login-password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="ระบุรหัสผ่าน"
                disabled={loading}
                autoComplete="current-password"
                className="input-field pl-10"
              />
            </div>
          </div>

          {/* Submit */}
          <button
            id="btn-login-submit"
            type="submit"
            disabled={loading}
            className="btn btn-primary w-full mt-2"
          >
            {loading ? (
              <Loader2 className="w-5 h-5 animate-spin" />
            ) : (
              'เข้าสู่ระบบ'
            )}
          </button>
        </form>
      </div>

      <p className="mt-6 text-xs text-[#94A3B8]">
        © 2026 Restaurant POS · All rights reserved
      </p>
    </div>
  );
}
