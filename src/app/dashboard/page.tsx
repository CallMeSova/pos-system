'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { authService } from '../../services/auth.service';
import { tableService, Table } from '../../services/table.service';
import { orderService, Order } from '../../services/order.service';
import { api } from '../../services/api';
import {
  LogOut, BarChart3, TrendingUp, ShoppingBag, Layers,
  RefreshCw, LayoutGrid, ShieldAlert, CheckCircle2, Clock,
  CalendarDays, UtensilsCrossed, ChevronRight, DollarSign,
  CreditCard, QrCode, Users
} from 'lucide-react';

interface Payment {
  id: number;
  order_id: number;
  amount: number;
  payment_method: 'cash' | 'credit_card' | 'promptpay';
  status: string;
  paid_at: string;
  orders?: {
    id: number;
    total_amount: number;
    tables?: { table_number: string };
  };
}

export default function DashboardPage() {
  const router = useRouter();

  const [currentUser, setCurrentUser] = useState<any>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [tables, setTables] = useState<Table[]>([]);
  const [allOrders, setAllOrders] = useState<Order[]>([]);
  const [payments, setPayments] = useState<Payment[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    const user = authService.getCurrentUser();
    if (!user) { router.push('/login'); return; }
    setCurrentUser(user);
    if (user.role === 'admin' || user.role === 'manager') {
      setIsAdmin(true);
      loadDashboardData();
    } else {
      setIsAdmin(false);
      setLoading(false);
    }
  }, []);

  const loadDashboardData = async () => {
    setRefreshing(true);
    try {
      const [allTables, orders, paymentsRes] = await Promise.all([
        tableService.getTables(),
        orderService.getOrders(),
        api.get('/api/payments', { params: { status: 'completed' } }),
      ]);
      setTables(allTables);
      setAllOrders(orders);
      setPayments(paymentsRes.data.data || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const completedOrders = allOrders.filter(o => o.status === 'completed');
  const activeOrdersCount = allOrders.filter(o => ['pending', 'cooking', 'served'].includes(o.status)).length;
  const totalRevenue = payments.reduce((sum, p) => sum + Number(p.amount), 0);
  const occupiedTables = tables.filter(t => t.status === 'occupied').length;
  const emptyTables = tables.filter(t => t.status === 'available').length;

  // Build real hourly revenue chart from payments
  const buildHourlyData = () => {
    const today = new Date();
    const todayStr = today.toISOString().split('T')[0];
    const todayPayments = payments.filter(p => p.paid_at?.startsWith(todayStr));

    const hours = [8, 10, 12, 14, 16, 18, 20, 22];
    const buckets: { label: string; amount: number }[] = hours.map(h => ({
      label: `${String(h).padStart(2, '0')}:00`,
      amount: 0,
    }));

    todayPayments.forEach(p => {
      const hour = new Date(p.paid_at).getHours();
      const bucketIdx = hours.findIndex((h, i) => hour >= h && (i === hours.length - 1 || hour < hours[i + 1]));
      if (bucketIdx >= 0) buckets[bucketIdx].amount += Number(p.amount);
    });

    const maxAmt = Math.max(...buckets.map(b => b.amount), 1);
    return buckets.map(b => ({ ...b, pct: Math.round((b.amount / maxAmt) * 100) }));
  };

  const hourlyData = buildHourlyData();

  // Payment method breakdown
  const cashTotal = payments.filter(p => p.payment_method === 'cash').reduce((s, p) => s + Number(p.amount), 0);
  const cardTotal = payments.filter(p => p.payment_method === 'credit_card').reduce((s, p) => s + Number(p.amount), 0);
  const qrTotal = payments.filter(p => p.payment_method === 'promptpay').reduce((s, p) => s + Number(p.amount), 0);

  /* ── Loading ── */
  if (loading) {
    return (
      <div className="min-h-screen bg-[#F8FAFC] flex items-center justify-center">
        <RefreshCw className="w-8 h-8 animate-spin text-[#F97316]" />
      </div>
    );
  }

  /* ── Access Denied ── */
  if (!isAdmin) {
    return (
      <div className="min-h-screen bg-[#F8FAFC] flex items-center justify-center p-4">
        <div className="w-full max-w-sm bg-white border border-[#E2E8F0] rounded-2xl shadow-sm p-6 text-center">
          <div className="w-16 h-16 bg-[#FEF2F2] rounded-full flex items-center justify-center mx-auto mb-4">
            <ShieldAlert className="w-8 h-8 text-[#EF4444]" />
          </div>
          <h2 className="text-xl font-extrabold text-[#0F172A] mb-2">ไม่มีสิทธิ์เข้าถึง</h2>
          <p className="text-sm text-[#475569] mb-6">
            เฉพาะผู้บริหาร (Manager) หรือแอดมิน (Admin) เท่านั้น
          </p>
          <div className="space-y-2.5">
            <button onClick={() => router.push('/pos')} className="btn btn-primary w-full">
              ไปหน้า POS
            </button>
            <button
              onClick={() => { authService.logout(); router.push('/login'); }}
              className="btn btn-secondary w-full"
            >
              ออกจากระบบ
            </button>
          </div>
        </div>
      </div>
    );
  }

  const kpiCards = [
    {
      label: 'รายได้วันนี้',
      value: `฿${totalRevenue.toLocaleString()}`,
      icon: TrendingUp,
      bg: '#ECFDF5',
      color: '#10B981',
      sub: `${payments.length} รายการชำระ`,
    },
    {
      label: 'ออเดอร์ปิดบิล',
      value: `${completedOrders.length}`,
      icon: CheckCircle2,
      bg: '#FFF7ED',
      color: '#F97316',
      sub: 'บิลชำระเสร็จสิ้น',
    },
    {
      label: 'คิวในครัว',
      value: `${activeOrdersCount}`,
      icon: Clock,
      bg: '#EFF6FF',
      color: '#3B82F6',
      sub: 'pending/cooking/served',
    },
    {
      label: 'สถานะโต๊ะ',
      value: `${occupiedTables} / ${emptyTables}`,
      icon: Layers,
      bg: '#F5F3FF',
      color: '#8B5CF6',
      sub: 'มีลูกค้า / ว่าง',
    },
  ];

  const navItems = [
    { label: 'จัดการเมนูอาหาร', icon: UtensilsCrossed, path: '/dashboard/menu', color: '#F97316', bg: '#FFF7ED' },
    { label: 'จัดการการจองโต๊ะ', icon: CalendarDays, path: '/dashboard/reservations', color: '#3B82F6', bg: '#EFF6FF' },
    { label: 'หน้า POS', icon: LayoutGrid, path: '/pos', color: '#10B981', bg: '#ECFDF5' },
  ];

  return (
    <div className="min-h-screen bg-[#F8FAFC] flex flex-col">

      {/* ── Header ── */}
      <header className="bg-white border-b border-[#E2E8F0] px-4 py-3 flex items-center justify-between sticky top-0 z-10 shadow-sm">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 bg-[#F97316] text-white rounded-xl flex items-center justify-center">
            <BarChart3 className="w-5 h-5" />
          </div>
          <div>
            <h1 className="font-bold text-[#0F172A] text-sm leading-none">Admin Dashboard</h1>
            <p className="text-[10px] text-[#94A3B8] leading-none mt-0.5">{currentUser?.name}</p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            id="btn-refresh-dashboard"
            onClick={loadDashboardData}
            disabled={refreshing}
            className="w-9 h-9 flex items-center justify-center rounded-lg bg-[#F8FAFC] border border-[#E2E8F0] text-[#94A3B8] hover:border-[#CBD5E1] transition-colors"
          >
            <RefreshCw className={`w-4 h-4 ${refreshing ? 'animate-spin text-[#F97316]' : ''}`} />
          </button>
          <button
            id="btn-dashboard-logout"
            onClick={() => { authService.logout(); router.push('/login'); }}
            className="w-9 h-9 flex items-center justify-center rounded-lg text-[#94A3B8] hover:bg-[#FEF2F2] hover:text-[#EF4444] transition-colors"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </header>

      {/* ── Body ── */}
      <main className="flex-1 p-4 lg:p-6 space-y-5 max-w-6xl w-full mx-auto">

        {/* Quick Nav */}
        <div className="grid grid-cols-3 gap-3">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.path}
                onClick={() => router.push(item.path)}
                className="bg-white border border-[#E2E8F0] rounded-2xl p-3 flex flex-col items-center gap-2 text-center hover:shadow-md hover:border-[#CBD5E1] transition-all active:scale-95 group"
              >
                <div className="w-10 h-10 rounded-xl flex items-center justify-center" style={{ background: item.bg }}>
                  <Icon className="w-5 h-5" style={{ color: item.color }} />
                </div>
                <span className="text-xs font-semibold text-[#475569] group-hover:text-[#0F172A] transition-colors leading-tight">{item.label}</span>
                <ChevronRight className="w-3.5 h-3.5 text-[#CBD5E1]" />
              </button>
            );
          })}
        </div>

        {/* KPI Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          {kpiCards.map((card, i) => {
            const Icon = card.icon;
            return (
              <div key={i} className="bg-white border border-[#E2E8F0] rounded-2xl p-4 shadow-sm">
                <div className="flex items-center justify-between mb-3">
                  <p className="text-xs text-[#94A3B8] font-medium">{card.label}</p>
                  <div className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0" style={{ background: card.bg }}>
                    <Icon className="w-4 h-4" style={{ color: card.color }} />
                  </div>
                </div>
                <p className="text-2xl font-extrabold text-[#0F172A] leading-tight">{card.value}</p>
                <p className="text-[10px] text-[#94A3B8] mt-1">{card.sub}</p>
              </div>
            );
          })}
        </div>

        {/* Charts & Recent */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">

          {/* Hourly Revenue Bar Chart (Real Data) */}
          <div className="lg:col-span-7 bg-white border border-[#E2E8F0] rounded-2xl p-5 shadow-sm">
            <div className="mb-4">
              <h3 className="font-bold text-[#0F172A] text-sm">ยอดขายตามช่วงเวลาวันนี้</h3>
              <p className="text-xs text-[#94A3B8]">
                {payments.length > 0 ? 'ข้อมูลจริงจาก API' : 'ยังไม่มีรายการวันนี้'}
              </p>
            </div>
            <div className="h-48 flex items-end gap-2 pb-1">
              {hourlyData.map((bar, i) => (
                <div key={i} className="flex-1 flex flex-col items-center gap-2 h-full justify-end group cursor-pointer">
                  <div className="text-[10px] font-bold text-[#F97316] opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap">
                    {bar.amount > 0 ? `฿${bar.amount.toLocaleString()}` : ''}
                  </div>
                  <div
                    className="w-full rounded-t-xl transition-all duration-300 group-hover:brightness-95 min-h-[4px]"
                    style={{
                      height: `${Math.max(bar.pct, 2)}%`,
                      background: bar.pct > 0
                        ? `linear-gradient(to top, #F97316, #FBBF24)`
                        : '#F1F5F9',
                    }}
                  />
                  <span className="text-[10px] text-[#94A3B8] font-medium shrink-0">{bar.label}</span>
                </div>
              ))}
            </div>
            <div className="flex justify-between text-xs text-[#94A3B8] mt-3 pt-3 border-t border-[#F1F5F9]">
              <span>รายได้รวมวันนี้: ฿{totalRevenue.toLocaleString()}</span>
              <span className="text-[#10B981] font-semibold">{completedOrders.length} บิล</span>
            </div>
          </div>

          {/* Recent Payments */}
          <div className="lg:col-span-5 bg-white border border-[#E2E8F0] rounded-2xl p-5 shadow-sm">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="font-bold text-[#0F172A] text-sm">บิลล่าสุด</h3>
                <p className="text-xs text-[#94A3B8]">5 รายการล่าสุด</p>
              </div>
              <ShoppingBag className="w-4 h-4 text-[#94A3B8]" />
            </div>

            <div className="space-y-3">
              {payments.length === 0 ? (
                <div className="py-8 text-center text-[#94A3B8]">
                  <p className="text-sm">ยังไม่มีรายการวันนี้</p>
                </div>
              ) : (
                payments.slice(0, 5).map(pay => {
                  const methodIcon = pay.payment_method === 'cash'
                    ? DollarSign
                    : pay.payment_method === 'credit_card'
                    ? CreditCard
                    : QrCode;
                  const MethodIcon = methodIcon;
                  return (
                    <div
                      key={pay.id}
                      className="flex items-center justify-between py-2.5 border-b border-[#F1F5F9] last:border-0 last:pb-0"
                    >
                      <div className="flex items-center gap-2">
                        <div className="w-8 h-8 rounded-lg bg-[#FFF7ED] flex items-center justify-center">
                          <MethodIcon className="w-3.5 h-3.5 text-[#F97316]" />
                        </div>
                        <div>
                          <p className="text-sm font-semibold text-[#0F172A]">
                            โต๊ะ {pay.orders?.tables?.table_number || '–'}
                          </p>
                          <p className="text-[10px] text-[#94A3B8]">#{pay.order_id}</p>
                        </div>
                      </div>
                      <div className="text-right">
                        <p className="text-sm font-bold text-[#10B981]">+฿{Number(pay.amount).toFixed(0)}</p>
                        <p className="text-[10px] text-[#94A3B8]">{pay.payment_method}</p>
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            <button
              onClick={loadDashboardData}
              className="btn btn-secondary w-full text-xs mt-4"
              style={{ minHeight: '40px' }}
            >
              <RefreshCw className="w-3.5 h-3.5" />
              รีเฟรชข้อมูล
            </button>
          </div>
        </div>

        {/* Payment Methods Breakdown */}
        <div className="bg-white border border-[#E2E8F0] rounded-2xl p-5 shadow-sm">
          <h3 className="font-bold text-[#0F172A] text-sm mb-4">สัดส่วนช่องทางการชำระเงิน</h3>
          <div className="grid grid-cols-3 gap-3">
            {[
              { label: 'เงินสด', icon: DollarSign, amount: cashTotal, color: '#10B981', bg: '#ECFDF5' },
              { label: 'บัตรเครดิต', icon: CreditCard, amount: cardTotal, color: '#3B82F6', bg: '#EFF6FF' },
              { label: 'พร้อมเพย์', icon: QrCode, amount: qrTotal, color: '#8B5CF6', bg: '#F5F3FF' },
            ].map((m) => {
              const Icon = m.icon;
              const pct = totalRevenue > 0 ? Math.round((m.amount / totalRevenue) * 100) : 0;
              return (
                <div key={m.label} className="rounded-xl border border-[#E2E8F0] p-3 text-center">
                  <div className="w-10 h-10 rounded-xl flex items-center justify-center mx-auto mb-2" style={{ background: m.bg }}>
                    <Icon className="w-5 h-5" style={{ color: m.color }} />
                  </div>
                  <p className="text-xs text-[#94A3B8] font-medium mb-1">{m.label}</p>
                  <p className="font-extrabold text-[#0F172A] text-sm">฿{m.amount.toLocaleString()}</p>
                  <p className="text-[10px] text-[#94A3B8] mt-0.5">{pct}%</p>
                </div>
              );
            })}
          </div>
        </div>

        {/* Tables Overview */}
        <div className="bg-white border border-[#E2E8F0] rounded-2xl p-5 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-bold text-[#0F172A] text-sm">สถานะโต๊ะอาหาร</h3>
            <div className="flex items-center gap-3 text-xs text-[#94A3B8]">
              <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-[#10B981] inline-block" />ว่าง</span>
              <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-[#EF4444] inline-block" />มีลูกค้า</span>
              <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-[#F59E0B] inline-block" />จอง</span>
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            {tables.map(table => {
              const cfg =
                table.status === 'occupied'
                  ? { bg: '#FEF2F2', border: '#FCA5A5', text: '#991B1B' }
                  : table.status === 'reserved'
                    ? { bg: '#FFFBEB', border: '#FCD34D', text: '#92400E' }
                    : { bg: '#ECFDF5', border: '#6EE7B7', text: '#065F46' };
              return (
                <div
                  key={table.id}
                  className="w-14 h-14 rounded-xl border-2 flex flex-col items-center justify-center text-center"
                  style={{ background: cfg.bg, borderColor: cfg.border }}
                >
                  <span className="text-base font-extrabold" style={{ color: cfg.text }}>
                    {table.table_number}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

      </main>
    </div>
  );
}
