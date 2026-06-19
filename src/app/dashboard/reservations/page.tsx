'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { authService } from '../../../services/auth.service';
import { tableService, Table } from '../../../services/table.service';
import { reservationService, Reservation } from '../../../services/reservation.service';
import {
  ArrowLeft, CalendarDays, RefreshCw, Plus, Pencil, Trash2,
  Phone, User, Clock, CheckCircle2, X, ShieldAlert, Loader2
} from 'lucide-react';

const STATUS_CONFIG = {
  pending:   { label: 'รอยืนยัน',  bg: '#FFFBEB', text: '#92400E', border: '#FCD34D', dot: '#F59E0B' },
  confirmed: { label: 'ยืนยันแล้ว', bg: '#ECFDF5', text: '#065F46', border: '#6EE7B7', dot: '#10B981' },
  cancelled: { label: 'ยกเลิก',     bg: '#FEF2F2', text: '#991B1B', border: '#FCA5A5', dot: '#EF4444' },
  completed: { label: 'เสร็จสิ้น',  bg: '#F5F3FF', text: '#4C1D95', border: '#C4B5FD', dot: '#8B5CF6' },
};

interface FormData {
  table_id: number | '';
  customer_name: string;
  customer_phone: string;
  reservation_time: string;
  status: 'pending' | 'confirmed' | 'cancelled' | 'completed';
}

export default function ReservationsPage() {
  const router = useRouter();

  const [reservations, setReservations] = useState<Reservation[]>([]);
  const [tables, setTables] = useState<Table[]>([]);
  const [loading, setLoading] = useState(true);
  const [isAdmin, setIsAdmin] = useState(false);
  const [statusFilter, setStatusFilter] = useState<string>('all');

  // Modal
  const [showModal, setShowModal] = useState(false);
  const [editTarget, setEditTarget] = useState<Reservation | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [form, setForm] = useState<FormData>({
    table_id: '',
    customer_name: '',
    customer_phone: '',
    reservation_time: '',
    status: 'pending',
  });

  useEffect(() => {
    const user = authService.getCurrentUser();
    if (!user) { router.push('/login'); return; }
    if (user.role !== 'admin' && user.role !== 'manager') {
      setIsAdmin(false);
      setLoading(false);
      return;
    }
    setIsAdmin(true);
    loadData();
  }, []);

  const loadData = async () => {
    setLoading(true);
    try {
      const [reservs, tabs] = await Promise.all([
        reservationService.getReservations(),
        tableService.getTables(),
      ]);
      setReservations(reservs);
      setTables(tabs);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleOpenCreate = () => {
    const now = new Date();
    now.setMinutes(0, 0, 0);
    now.setHours(now.getHours() + 1);
    setForm({
      table_id: '',
      customer_name: '',
      customer_phone: '',
      reservation_time: now.toISOString().slice(0, 16),
      status: 'pending',
    });
    setEditTarget(null);
    setShowModal(true);
  };

  const handleOpenEdit = (r: Reservation) => {
    setForm({
      table_id: r.table_id,
      customer_name: r.customer_name,
      customer_phone: r.customer_phone,
      reservation_time: r.reservation_time.slice(0, 16),
      status: r.status,
    });
    setEditTarget(r);
    setShowModal(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.table_id || !form.customer_name || !form.customer_phone || !form.reservation_time) return;
    setSubmitting(true);
    try {
      const payload = {
        table_id: Number(form.table_id),
        customer_name: form.customer_name,
        customer_phone: form.customer_phone,
        reservation_time: new Date(form.reservation_time).toISOString(),
        status: form.status,
      };
      if (editTarget) {
        await reservationService.updateReservation(editTarget.id, payload);
      } else {
        await reservationService.createReservation(payload);
      }
      setShowModal(false);
      await loadData();
    } catch (err) {
      alert('เกิดข้อผิดพลาด กรุณาลองใหม่');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id: number) => {
    if (!confirm('ยืนยันการลบการจองนี้?')) return;
    try {
      await reservationService.deleteReservation(id);
      await loadData();
    } catch {
      alert('ลบไม่สำเร็จ');
    }
  };

  const handleUpdateStatus = async (r: Reservation, newStatus: Reservation['status']) => {
    try {
      await reservationService.updateReservation(r.id, { status: newStatus });
      setReservations(prev => prev.map(x => x.id === r.id ? { ...x, status: newStatus } : x));
    } catch {
      alert('อัปเดตสถานะไม่สำเร็จ');
    }
  };

  const filtered = statusFilter === 'all'
    ? reservations
    : reservations.filter(r => r.status === statusFilter);

  const formatDT = (dtStr: string) => {
    const d = new Date(dtStr);
    return d.toLocaleString('th-TH', { dateStyle: 'medium', timeStyle: 'short' });
  };

  /* ── Access Denied ── */
  if (!loading && !isAdmin) {
    return (
      <div className="min-h-screen bg-[#F8FAFC] flex items-center justify-center p-4">
        <div className="w-full max-w-sm bg-white border border-[#E2E8F0] rounded-2xl p-6 text-center">
          <ShieldAlert className="w-10 h-10 text-[#EF4444] mx-auto mb-4" />
          <h2 className="font-extrabold text-[#0F172A] text-xl mb-2">ไม่มีสิทธิ์เข้าถึง</h2>
          <button onClick={() => router.push('/')} className="btn btn-primary w-full mt-4">กลับหน้าหลัก</button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F8FAFC] flex flex-col">

      {/* Header */}
      <header className="bg-white border-b border-[#E2E8F0] px-4 py-3 flex items-center justify-between sticky top-0 z-10 shadow-sm">
        <div className="flex items-center gap-3">
          <button
            id="btn-back-dashboard"
            onClick={() => router.push('/dashboard')}
            className="w-9 h-9 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] flex items-center justify-center text-[#475569] hover:border-[#CBD5E1] transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div className="w-9 h-9 bg-[#3B82F6] text-white rounded-xl flex items-center justify-center">
            <CalendarDays className="w-5 h-5" />
          </div>
          <div>
            <h1 className="font-bold text-[#0F172A] text-sm leading-none">จัดการการจองโต๊ะ</h1>
            <p className="text-[10px] text-[#94A3B8] leading-none mt-0.5">{reservations.length} รายการทั้งหมด</p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={loadData}
            className="w-9 h-9 flex items-center justify-center rounded-lg bg-[#F8FAFC] border border-[#E2E8F0] text-[#94A3B8] hover:border-[#CBD5E1] transition-colors"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin text-[#F97316]' : ''}`} />
          </button>
          <button
            id="btn-create-reservation"
            onClick={handleOpenCreate}
            className="btn btn-primary text-sm px-4"
            style={{ minHeight: '38px' }}
          >
            <Plus className="w-4 h-4" />
            เพิ่มการจอง
          </button>
        </div>
      </header>

      {/* Filter Tabs */}
      <div className="bg-white border-b border-[#E2E8F0] px-4 py-2 flex gap-2 overflow-x-auto scroll-thin">
        {[
          { key: 'all', label: 'ทั้งหมด' },
          { key: 'pending', label: 'รอยืนยัน' },
          { key: 'confirmed', label: 'ยืนยันแล้ว' },
          { key: 'cancelled', label: 'ยกเลิก' },
          { key: 'completed', label: 'เสร็จสิ้น' },
        ].map(tab => (
          <button
            key={tab.key}
            onClick={() => setStatusFilter(tab.key)}
            className={`px-4 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap transition-all shrink-0 ${
              statusFilter === tab.key
                ? 'bg-[#3B82F6] text-white'
                : 'bg-[#F1F5F9] text-[#475569] hover:bg-[#E2E8F0]'
            }`}
          >
            {tab.label}
            {tab.key !== 'all' && (
              <span className="ml-1 opacity-70">
                ({reservations.filter(r => r.status === tab.key).length})
              </span>
            )}
          </button>
        ))}
      </div>

      {/* Content */}
      <main className="flex-1 p-4 lg:p-6 max-w-5xl w-full mx-auto">

        {loading ? (
          <div className="flex flex-col items-center justify-center h-64 text-[#94A3B8]">
            <RefreshCw className="w-8 h-8 animate-spin text-[#3B82F6] mb-3" />
            <p className="text-sm font-medium">กำลังโหลดข้อมูลการจอง...</p>
          </div>

        ) : filtered.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-64 text-center">
            <div className="w-20 h-20 bg-[#EFF6FF] rounded-full flex items-center justify-center mb-4">
              <CalendarDays className="w-10 h-10 text-[#3B82F6]" />
            </div>
            <h3 className="font-bold text-xl text-[#0F172A] mb-1">ไม่มีรายการจอง</h3>
            <p className="text-sm text-[#94A3B8]">กด "เพิ่มการจอง" เพื่อเพิ่มรายการใหม่</p>
          </div>

        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {filtered.map(r => {
              const cfg = STATUS_CONFIG[r.status] || STATUS_CONFIG.pending;
              return (
                <div
                  key={r.id}
                  id={`reservation-card-${r.id}`}
                  className="bg-white border border-[#E2E8F0] rounded-2xl overflow-hidden hover:shadow-md transition-all"
                >
                  {/* Card header */}
                  <div
                    className="px-4 py-3 flex items-center justify-between border-b border-[#F1F5F9]"
                    style={{ background: cfg.bg }}
                  >
                    <div className="flex items-center gap-2">
                      <div className="w-2 h-2 rounded-full" style={{ background: cfg.dot }} />
                      <span className="text-xs font-bold" style={{ color: cfg.text }}>{cfg.label}</span>
                    </div>
                    <span className="text-[10px] text-[#94A3B8]">#{r.id}</span>
                  </div>

                  {/* Card body */}
                  <div className="p-4 space-y-3">
                    <div className="flex items-center gap-2">
                      <User className="w-4 h-4 text-[#94A3B8] shrink-0" />
                      <span className="font-semibold text-sm text-[#0F172A]">{r.customer_name}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Phone className="w-4 h-4 text-[#94A3B8] shrink-0" />
                      <span className="text-sm text-[#475569]">{r.customer_phone}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Clock className="w-4 h-4 text-[#94A3B8] shrink-0" />
                      <span className="text-sm text-[#475569]">{formatDT(r.reservation_time)}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <CalendarDays className="w-4 h-4 text-[#94A3B8] shrink-0" />
                      <span className="text-sm text-[#475569]">
                        โต๊ะ {r.tables?.table_number || r.table_id}
                        {r.tables?.capacity && ` (${r.tables.capacity} ที่นั่ง)`}
                      </span>
                    </div>
                  </div>

                  {/* Quick status actions */}
                  {r.status === 'pending' && (
                    <div className="px-4 pb-3 flex gap-2">
                      <button
                        onClick={() => handleUpdateStatus(r, 'confirmed')}
                        className="flex-1 flex items-center justify-center gap-1.5 py-2 text-xs font-semibold bg-[#ECFDF5] text-[#065F46] rounded-xl hover:bg-[#10B981] hover:text-white transition-colors"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        ยืนยัน
                      </button>
                      <button
                        onClick={() => handleUpdateStatus(r, 'cancelled')}
                        className="flex-1 flex items-center justify-center gap-1.5 py-2 text-xs font-semibold bg-[#FEF2F2] text-[#991B1B] rounded-xl hover:bg-[#EF4444] hover:text-white transition-colors"
                      >
                        <X className="w-3.5 h-3.5" />
                        ยกเลิก
                      </button>
                    </div>
                  )}

                  {/* Card actions */}
                  <div className="px-4 py-3 border-t border-[#F1F5F9] flex items-center gap-2">
                    <button
                      id={`btn-edit-reservation-${r.id}`}
                      onClick={() => handleOpenEdit(r)}
                      className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#475569] bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg hover:border-[#CBD5E1] transition-colors"
                    >
                      <Pencil className="w-3 h-3" />
                      แก้ไข
                    </button>
                    <button
                      id={`btn-delete-reservation-${r.id}`}
                      onClick={() => handleDelete(r.id)}
                      className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#EF4444] bg-[#FEF2F2] rounded-lg hover:bg-[#EF4444] hover:text-white transition-colors"
                    >
                      <Trash2 className="w-3 h-3" />
                      ลบ
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </main>

      {/* Modal */}
      {showModal && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 backdrop-blur-sm px-4 py-6"
          onClick={() => setShowModal(false)}
        >
          <div
            className="bg-white rounded-2xl w-full max-w-md shadow-xl"
            onClick={e => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div className="flex items-center justify-between px-5 pt-4 pb-3 border-b border-[#E2E8F0]">
              <div className="flex items-center gap-2">
                <CalendarDays className="w-5 h-5 text-[#3B82F6]" />
                <h2 className="font-bold text-[#0F172A]">
                  {editTarget ? 'แก้ไขการจอง' : 'เพิ่มการจองใหม่'}
                </h2>
              </div>
              <button
                onClick={() => setShowModal(false)}
                className="w-8 h-8 flex items-center justify-center rounded-lg text-[#94A3B8] hover:text-[#475569]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Body */}
            <form onSubmit={handleSubmit} className="p-5 space-y-4">

              <div>
                <label className="block text-sm font-semibold text-[#0F172A] mb-1.5">ชื่อลูกค้า *</label>
                <input
                  id="reservation-customer-name"
                  type="text"
                  required
                  value={form.customer_name}
                  onChange={e => setForm(f => ({ ...f, customer_name: e.target.value }))}
                  placeholder="ชื่อ-นามสกุล"
                  className="input-field"
                />
              </div>

              <div>
                <label className="block text-sm font-semibold text-[#0F172A] mb-1.5">เบอร์โทรศัพท์ *</label>
                <input
                  id="reservation-customer-phone"
                  type="tel"
                  required
                  value={form.customer_phone}
                  onChange={e => setForm(f => ({ ...f, customer_phone: e.target.value }))}
                  placeholder="0xx-xxx-xxxx"
                  className="input-field"
                />
              </div>

              <div>
                <label className="block text-sm font-semibold text-[#0F172A] mb-1.5">โต๊ะ *</label>
                <select
                  id="reservation-table"
                  required
                  value={form.table_id}
                  onChange={e => setForm(f => ({ ...f, table_id: Number(e.target.value) }))}
                  className="input-field"
                >
                  <option value="">เลือกโต๊ะ</option>
                  {tables.map(t => (
                    <option key={t.id} value={t.id}>
                      โต๊ะ {t.table_number} ({t.capacity} ที่นั่ง) — {t.status === 'available' ? 'ว่าง' : t.status === 'occupied' ? 'มีลูกค้า' : 'จองแล้ว'}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-semibold text-[#0F172A] mb-1.5">วันและเวลาจอง *</label>
                <input
                  id="reservation-time"
                  type="datetime-local"
                  required
                  value={form.reservation_time}
                  onChange={e => setForm(f => ({ ...f, reservation_time: e.target.value }))}
                  className="input-field"
                />
              </div>

              {editTarget && (
                <div>
                  <label className="block text-sm font-semibold text-[#0F172A] mb-1.5">สถานะ</label>
                  <select
                    id="reservation-status"
                    value={form.status}
                    onChange={e => setForm(f => ({ ...f, status: e.target.value as any }))}
                    className="input-field"
                  >
                    <option value="pending">รอยืนยัน</option>
                    <option value="confirmed">ยืนยันแล้ว</option>
                    <option value="cancelled">ยกเลิก</option>
                    <option value="completed">เสร็จสิ้น</option>
                  </select>
                </div>
              )}

              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="btn btn-secondary flex-1 text-sm"
                >
                  ยกเลิก
                </button>
                <button
                  id="btn-submit-reservation"
                  type="submit"
                  disabled={submitting}
                  className="btn btn-primary flex-1 text-sm"
                >
                  {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : (editTarget ? 'บันทึกการแก้ไข' : 'สร้างการจอง')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
