'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { authService } from '../../services/auth.service';
import { orderService, Order, OrderItem } from '../../services/order.service';
import {
  LogOut, Clock, ChefHat, RefreshCw, CheckCircle2, Flame, AlertCircle, Utensils
} from 'lucide-react';

interface FullOrder extends Order {
  items: OrderItem[];
}

export default function KitchenPage() {
  const router = useRouter();
  const [currentUser, setCurrentUser] = useState<any>(null);
  const [orders, setOrders] = useState<FullOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [lastUpdated, setLastUpdated] = useState<Date>(new Date());

  useEffect(() => {
    const user = authService.getCurrentUser();
    if (!user) { router.push('/login'); return; }
    setCurrentUser(user);
    loadKitchenOrders();

    const interval = setInterval(() => silentRefresh(), 6000);
    return () => clearInterval(interval);
  }, []);

  const loadKitchenOrders = async () => {
    setLoading(true);
    try { await fetchActiveOrders(); }
    catch (err) { console.error(err); }
    finally { setLoading(false); }
  };

  const silentRefresh = async () => {
    setRefreshing(true);
    try { await fetchActiveOrders(); }
    catch (err) { console.error(err); }
    finally { setRefreshing(false); }
  };

  const fetchActiveOrders = async () => {
    const [pending, cooking] = await Promise.all([
      orderService.getOrders('pending'),
      orderService.getOrders('cooking'),
    ]);
    const activeOrders = [...pending, ...cooking];
    activeOrders.sort((a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime());

    const fullOrders: FullOrder[] = await Promise.all(
      activeOrders.map(async (order) => {
        const items = await orderService.getOrderItems(order.id);
        return { ...order, items };
      })
    );
    setOrders(fullOrders);
    setLastUpdated(new Date());
  };

  const handleUpdateStatus = async (orderId: number, status: Order['status']) => {
    try {
      await orderService.updateOrderStatus(orderId, status);
      await fetchActiveOrders();
    } catch (err) {
      console.error(err);
      alert('ไม่สามารถอัปเดตสถานะได้');
    }
  };

  const formatTime = (dateStr: string) => {
    const diffMs = new Date().getTime() - new Date(dateStr).getTime();
    const diffMins = Math.floor(diffMs / 60000);
    if (diffMins < 1) return 'เมื่อสักครู่';
    return `${diffMins} นาที`;
  };

  const isUrgent = (dateStr: string) => {
    const diffMins = Math.floor((new Date().getTime() - new Date(dateStr).getTime()) / 60000);
    return diffMins >= 15;
  };

  return (
    <div className="min-h-screen bg-[#F1F5F9] flex flex-col font-sans">

      {/* ── Header ── */}
      <header className="bg-white border-b border-[#E2E8F0] px-4 py-3 flex items-center justify-between sticky top-0 z-20 shadow-sm">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-[#F97316] text-white rounded-xl flex items-center justify-center">
            <ChefHat className="w-5 h-5" />
          </div>
          <div>
            <h1 className="font-bold text-[#0F172A] text-base leading-none">Kitchen Display</h1>
            <div className="flex items-center gap-1.5 mt-0.5">
              {refreshing ? (
                <RefreshCw className="w-3 h-3 animate-spin text-[#F97316]" />
              ) : (
                <div className="w-2 h-2 rounded-full bg-[#10B981] animate-pulse" />
              )}
              <span className="text-[10px] text-[#94A3B8]">
                อัปเดต: {lastUpdated.toLocaleTimeString('th-TH', { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
              </span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <div className="hidden sm:flex items-center gap-1.5 text-sm text-[#475569]">
            <Utensils className="w-4 h-4 text-[#F97316]" />
            <span className="font-medium">{currentUser?.name}</span>
          </div>

          {/* Queue count badge */}
          <div className="flex items-center gap-2">
            <div className="bg-[#FFF7ED] border border-[#FED7AA] rounded-xl px-3 py-1.5 text-center">
              <p className="text-[10px] text-[#92400E] font-semibold leading-none">คิวรอทำ</p>
              <p className="text-lg font-extrabold text-[#F97316] leading-none mt-0.5">
                {orders.length}
              </p>
            </div>
          </div>

          <button
            id="btn-kds-logout"
            onClick={() => { authService.logout(); router.push('/login'); }}
            className="w-9 h-9 flex items-center justify-center rounded-lg text-[#94A3B8] hover:bg-[#FEF2F2] hover:text-[#EF4444] transition-colors"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </header>

      {/* ── Orders Grid ── */}
      <main className="flex-1 p-4 lg:p-6 overflow-y-auto scroll-thin">

        {loading ? (
          <div className="flex flex-col items-center justify-center h-64 text-[#94A3B8]">
            <RefreshCw className="w-8 h-8 animate-spin text-[#F97316] mb-3" />
            <p className="text-sm font-medium">กำลังโหลดคิวอาหาร...</p>
          </div>

        ) : orders.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-64">
            <div className="w-20 h-20 bg-[#ECFDF5] rounded-full flex items-center justify-center mb-4">
              <CheckCircle2 className="w-10 h-10 text-[#10B981]" />
            </div>
            <h3 className="font-bold text-xl text-[#0F172A] mb-1">ไม่มีคิวในครัว</h3>
            <p className="text-sm text-[#94A3B8]">ทุกออเดอร์เสร็จสิ้นแล้ว 🎉</p>
          </div>

        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {orders.map(order => {
              const isCooking = order.status === 'cooking';
              const urgent = isUrgent(order.created_at);

              return (
                <div
                  key={order.id}
                  id={`kds-order-${order.id}`}
                  className={`bg-white rounded-2xl border-2 flex flex-col overflow-hidden shadow-sm transition-all ${
                    urgent
                      ? 'border-[#EF4444] shadow-red-100'
                      : isCooking
                        ? 'border-[#F97316] shadow-orange-100'
                        : 'border-[#E2E8F0]'
                  }`}
                >
                  {/* Card Header */}
                  <div
                    className={`px-4 py-3 flex items-center justify-between ${
                      urgent ? 'bg-[#FEF2F2]' : isCooking ? 'bg-[#FFF7ED]' : 'bg-[#F8FAFC]'
                    }`}
                  >
                    <div>
                      <span className={`text-2xl font-extrabold ${urgent ? 'text-[#EF4444]' : isCooking ? 'text-[#F97316]' : 'text-[#0F172A]'}`}>
                        โต๊ะ {order.tables?.table_number || '?'}
                      </span>
                      <p className="text-[10px] text-[#94A3B8] leading-none mt-0.5">#{order.id}</p>
                    </div>

                    <div className="text-right">
                      <div className={`inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs font-bold ${
                        isCooking
                          ? 'bg-[#FFF3E0] text-[#E65100]'
                          : 'bg-[#F1F5F9] text-[#475569]'
                      }`}>
                        {isCooking ? <Flame className="w-3 h-3" /> : <Clock className="w-3 h-3" />}
                        {isCooking ? 'กำลังทำ' : 'รอทำ'}
                      </div>
                      <div className={`flex items-center gap-1 mt-1 text-[10px] font-semibold ${urgent ? 'text-[#EF4444]' : 'text-[#94A3B8]'}`}>
                        {urgent && <AlertCircle className="w-3 h-3" />}
                        <Clock className="w-3 h-3" />
                        <span>{formatTime(order.created_at)}</span>
                      </div>
                    </div>
                  </div>

                  {/* Items List */}
                  <div className="flex-1 p-4 space-y-3 overflow-y-auto scroll-thin" style={{ minHeight: '140px', maxHeight: '240px' }}>
                    {order.items.map(item => (
                      <div key={item.id} className="border-b border-[#F1F5F9] pb-2.5 last:border-0 last:pb-0">
                        <div className="flex items-start justify-between gap-2">
                          <span className="font-semibold text-sm text-[#0F172A] flex-1 leading-tight">
                            {item.menu_items?.name}
                          </span>
                          <span className={`text-sm font-extrabold px-2 py-0.5 rounded-lg shrink-0 ${
                            isCooking ? 'bg-[#FFF7ED] text-[#F97316]' : 'bg-[#F1F5F9] text-[#475569]'
                          }`}>
                            ×{item.quantity}
                          </span>
                        </div>
                        {item.special_instructions && (
                          <div className="flex items-start gap-1.5 mt-1.5 bg-[#FEF2F2] border border-[#FCA5A5] rounded-lg p-1.5">
                            <AlertCircle className="w-3 h-3 text-[#EF4444] shrink-0 mt-0.5" />
                            <span className="text-[11px] text-[#991B1B] font-semibold leading-tight">
                              {item.special_instructions}
                            </span>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>

                  {/* Action */}
                  <div className="p-3 border-t border-[#F1F5F9]">
                    {!isCooking ? (
                      <button
                        id={`btn-start-cooking-${order.id}`}
                        onClick={() => handleUpdateStatus(order.id, 'cooking')}
                        className="btn btn-primary w-full text-sm"
                        style={{ minHeight: '48px' }}
                      >
                        <Flame className="w-4 h-4" />
                        เริ่มทำอาหาร
                      </button>
                    ) : (
                      <button
                        id={`btn-finish-cooking-${order.id}`}
                        onClick={() => handleUpdateStatus(order.id, 'served')}
                        className="btn btn-success w-full text-sm"
                        style={{ minHeight: '48px' }}
                      >
                        <CheckCircle2 className="w-4 h-4" />
                        ปรุงเสร็จแล้ว
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </main>
    </div>
  );
}
