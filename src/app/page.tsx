'use client';

import React from 'react';
import { useRouter } from 'next/navigation';
import {
  ChefHat, ClipboardList, LayoutGrid, BarChart3, Utensils, ArrowRight
} from 'lucide-react';

const portals = [
  {
    id: 'pos',
    title: 'แคชเชียร์ POS',
    description: 'จัดการโต๊ะ รับออเดอร์ และเช็คบิล',
    icon: LayoutGrid,
    path: '/pos',
    accent: '#F97316',
    accentLight: '#FFF7ED',
    badge: 'Cashier',
  },
  {
    id: 'waiter',
    title: 'พนักงานเสิร์ฟ',
    description: 'รับออเดอร์ข้างโต๊ะด้วยมือถือ',
    icon: ClipboardList,
    path: '/waiter',
    accent: '#3B82F6',
    accentLight: '#EFF6FF',
    badge: 'Waiter',
  },
  {
    id: 'kitchen',
    title: 'ห้องครัว KDS',
    description: 'คิวอาหาร อัปเดตสถานะแบบเรียลไทม์',
    icon: ChefHat,
    path: '/kitchen',
    accent: '#10B981',
    accentLight: '#ECFDF5',
    badge: 'Kitchen',
  },
  {
    id: 'dashboard',
    title: 'แดชบอร์ดผู้บริหาร',
    description: 'สรุปยอดขาย สถิติ และรายงาน',
    icon: BarChart3,
    path: '/dashboard',
    accent: '#8B5CF6',
    accentLight: '#F5F3FF',
    badge: 'Admin',
  },
];

export default function Home() {
  const router = useRouter();

  return (
    <div className="min-h-screen bg-[#F8FAFC] flex flex-col">

      {/* Header */}
      <header className="bg-white border-b border-[#E2E8F0] px-4 py-3 flex items-center justify-between sticky top-0 z-10">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 bg-[#F97316] text-white rounded-xl flex items-center justify-center shadow-sm">
            <Utensils className="w-5 h-5" />
          </div>
          <div>
            <p className="font-bold text-[#0F172A] text-sm leading-tight">RESTAURANT POS</p>
            <p className="text-[10px] text-[#94A3B8] leading-none">Management System</p>
          </div>
        </div>

        <button
          id="btn-login"
          onClick={() => router.push('/login')}
          className="btn btn-primary text-sm px-4 min-h-[38px]"
        >
          เข้าสู่ระบบ
        </button>
      </header>

      {/* Hero */}
      <div className="px-4 pt-8 pb-6 text-center">
        <div className="inline-flex items-center gap-1.5 bg-[#FFF7ED] text-[#F97316] text-xs font-semibold px-3 py-1.5 rounded-full mb-4">
          <div className="w-1.5 h-1.5 rounded-full bg-[#F97316] animate-pulse" />
          ระบบพร้อมใช้งาน
        </div>
        <h1 className="text-2xl font-extrabold text-[#0F172A] leading-snug mb-2">
          เลือกหน้าที่<br className="sm:hidden" />
          <span className="text-[#F97316]"> ต้องการใช้งาน</span>
        </h1>
        <p className="text-sm text-[#475569] max-w-xs mx-auto">
          แตะที่การ์ดด้านล่างเพื่อเข้าสู่หน้าควบคุมของแต่ละแผนก
        </p>
      </div>

      {/* Portal Cards */}
      <main className="flex-1 px-4 pb-8">
        <div className="max-w-2xl mx-auto grid grid-cols-1 sm:grid-cols-2 gap-3">
          {portals.map((portal) => {
            const Icon = portal.icon;
            return (
              <button
                key={portal.id}
                id={`portal-${portal.id}`}
                onClick={() => router.push(portal.path)}
                className="bg-white border border-[#E2E8F0] rounded-2xl p-5 text-left cursor-pointer transition-all duration-200 hover:shadow-md hover:border-[#CBD5E1] active:scale-[0.98] flex items-start gap-4 group"
                style={{ minHeight: '100px' }}
              >
                <div
                  className="w-12 h-12 rounded-xl flex items-center justify-center shrink-0 transition-transform group-active:scale-95"
                  style={{ background: portal.accentLight }}
                >
                  <Icon className="w-6 h-6" style={{ color: portal.accent }} />
                </div>

                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between mb-1">
                    <h3 className="font-bold text-[#0F172A] text-base leading-tight">
                      {portal.title}
                    </h3>
                    <ArrowRight
                      className="w-4 h-4 text-[#CBD5E1] group-hover:text-[#94A3B8] transition-colors shrink-0 ml-2"
                    />
                  </div>
                  <p className="text-sm text-[#475569] leading-snug">{portal.description}</p>
                  <span
                    className="inline-block mt-2 text-[10px] font-bold px-2 py-0.5 rounded-full"
                    style={{ background: portal.accentLight, color: portal.accent }}
                  >
                    {portal.badge}
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </main>

      {/* Footer */}
      <footer className="py-4 text-center text-xs text-[#94A3B8] border-t border-[#E2E8F0]">
        © 2026 Restaurant POS · All rights reserved
      </footer>
    </div>
  );
}
