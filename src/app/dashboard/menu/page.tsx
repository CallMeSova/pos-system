'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { authService } from '../../../services/auth.service';
import { menuService, MenuItem, Category } from '../../../services/menu.service';
import { api } from '../../../services/api';
import {
  ArrowLeft, UtensilsCrossed, RefreshCw, Plus, Pencil, Trash2,
  X, ShieldAlert, Loader2, Search, CheckCircle2, XCircle, ImageIcon
} from 'lucide-react';

interface FormData {
  category_id: number | '';
  name: string;
  description: string;
  price: string;
  is_available: boolean;
}

export default function MenuManagementPage() {
  const router = useRouter();

  const [menuItems, setMenuItems] = useState<MenuItem[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [isAdmin, setIsAdmin] = useState(false);

  const [searchQuery, setSearchQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState<number | null>(null);
  const [showUnavailable, setShowUnavailable] = useState(true);

  // Modal
  const [showModal, setShowModal] = useState(false);
  const [editTarget, setEditTarget] = useState<MenuItem | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [form, setForm] = useState<FormData>({
    category_id: '',
    name: '',
    description: '',
    price: '',
    is_available: true,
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
      const [items, cats] = await Promise.all([
        menuService.getMenuItems(),
        menuService.getCategories(),
      ]);
      setMenuItems(items);
      setCategories(cats);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleOpenCreate = () => {
    setForm({ category_id: '', name: '', description: '', price: '', is_available: true });
    setEditTarget(null);
    setShowModal(true);
  };

  const handleOpenEdit = (item: MenuItem) => {
    setForm({
      category_id: item.category_id,
      name: item.name,
      description: item.description || '',
      price: String(item.price),
      is_available: item.is_available,
    });
    setEditTarget(item);
    setShowModal(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name || !form.price) return;
    setSubmitting(true);
    try {
      const payload = {
        category_id: form.category_id ? Number(form.category_id) : null,
        name: form.name,
        description: form.description,
        price: parseFloat(form.price),
        is_available: form.is_available,
      };
      if (editTarget) {
        await api.put(`/api/menu-items/${editTarget.id}`, payload);
      } else {
        await api.post('/api/menu-items', payload);
      }
      setShowModal(false);
      await loadData();
    } catch {
      alert('เกิดข้อผิดพลาด กรุณาลองใหม่');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id: number, name: string) => {
    if (!confirm(`ยืนยันการลบ "${name}"?`)) return;
    try {
      await api.delete(`/api/menu-items/${id}`);
      setMenuItems(prev => prev.filter(i => i.id !== id));
    } catch {
      alert('ลบไม่สำเร็จ');
    }
  };

  const handleToggleAvailable = async (item: MenuItem) => {
    try {
      await api.put(`/api/menu-items/${item.id}`, { is_available: !item.is_available });
      setMenuItems(prev => prev.map(i => i.id === item.id ? { ...i, is_available: !i.is_available } : i));
    } catch {
      alert('อัปเดตสถานะไม่สำเร็จ');
    }
  };

  // Filtered items
  const filtered = menuItems.filter(item => {
    const matchCat = activeCategory === null || item.category_id === activeCategory;
    const matchSearch = !searchQuery || item.name.toLowerCase().includes(searchQuery.toLowerCase());
    const matchAvail = showUnavailable || item.is_available;
    return matchCat && matchSearch && matchAvail;
  });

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
            id="btn-back-from-menu"
            onClick={() => router.push('/dashboard')}
            className="w-9 h-9 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] flex items-center justify-center text-[#475569] hover:border-[#CBD5E1] transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div className="w-9 h-9 bg-[#F97316] text-white rounded-xl flex items-center justify-center">
            <UtensilsCrossed className="w-5 h-5" />
          </div>
          <div>
            <h1 className="font-bold text-[#0F172A] text-sm leading-none">จัดการเมนูอาหาร</h1>
            <p className="text-[10px] text-[#94A3B8] leading-none mt-0.5">{menuItems.length} รายการทั้งหมด</p>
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
            id="btn-create-menu-item"
            onClick={handleOpenCreate}
            className="btn btn-primary text-sm px-4"
            style={{ minHeight: '38px' }}
          >
            <Plus className="w-4 h-4" />
            เพิ่มเมนู
          </button>
        </div>
      </header>

      {/* Filter bar */}
      <div className="bg-white border-b border-[#E2E8F0] px-4 py-3 space-y-2">
        {/* Search */}
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#94A3B8]" />
          <input
            id="menu-admin-search"
            type="text"
            placeholder="ค้นหาชื่อเมนู..."
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            className="input-field pl-9 text-sm"
            style={{ minHeight: '40px' }}
          />
        </div>
        {/* Category + toggle */}
        <div className="flex gap-2 overflow-x-auto scroll-thin pb-1">
          <button
            onClick={() => setActiveCategory(null)}
            className={`px-3.5 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap shrink-0 transition-all ${
              activeCategory === null ? 'bg-[#F97316] text-white' : 'bg-[#F1F5F9] text-[#475569]'
            }`}
          >
            ทั้งหมด ({menuItems.length})
          </button>
          {categories.map(cat => (
            <button
              key={cat.id}
              onClick={() => setActiveCategory(cat.id)}
              className={`px-3.5 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap shrink-0 transition-all ${
                activeCategory === cat.id ? 'bg-[#F97316] text-white' : 'bg-[#F1F5F9] text-[#475569]'
              }`}
            >
              {cat.name} ({menuItems.filter(i => i.category_id === cat.id).length})
            </button>
          ))}
          <button
            onClick={() => setShowUnavailable(v => !v)}
            className={`px-3.5 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap shrink-0 transition-all ml-auto ${
              !showUnavailable ? 'bg-[#EF4444] text-white' : 'bg-[#F1F5F9] text-[#475569]'
            }`}
          >
            {showUnavailable ? 'ซ่อน "หมด"' : 'แสดง "หมด"'}
          </button>
        </div>
      </div>

      {/* Content */}
      <main className="flex-1 p-4 lg:p-6 max-w-6xl w-full mx-auto">

        {loading ? (
          <div className="flex flex-col items-center justify-center h-64 text-[#94A3B8]">
            <RefreshCw className="w-8 h-8 animate-spin text-[#F97316] mb-3" />
            <p className="text-sm font-medium">กำลังโหลดข้อมูลเมนู...</p>
          </div>

        ) : filtered.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-64 text-center">
            <div className="w-20 h-20 bg-[#FFF7ED] rounded-full flex items-center justify-center mb-4">
              <UtensilsCrossed className="w-10 h-10 text-[#F97316]" />
            </div>
            <h3 className="font-bold text-xl text-[#0F172A] mb-1">ไม่พบรายการเมนู</h3>
            <p className="text-sm text-[#94A3B8]">กด "เพิ่มเมนู" เพื่อเพิ่มรายการใหม่</p>
          </div>

        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {filtered.map(item => (
              <div
                key={item.id}
                id={`menu-card-${item.id}`}
                className={`bg-white border rounded-2xl overflow-hidden hover:shadow-md transition-all ${
                  item.is_available ? 'border-[#E2E8F0]' : 'border-[#FCA5A5] opacity-70'
                }`}
              >
                {/* Image */}
                <div className="h-32 bg-[#F1F5F9] overflow-hidden relative">
                  {item.image_url ? (
                    <img src={item.image_url} alt={item.name} className="w-full h-full object-cover" />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center">
                      <ImageIcon className="w-10 h-10 text-[#CBD5E1]" />
                    </div>
                  )}
                  {/* Available badge */}
                  <div className={`absolute top-2 right-2 flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold ${
                    item.is_available
                      ? 'bg-[#ECFDF5] text-[#065F46]'
                      : 'bg-[#FEF2F2] text-[#991B1B]'
                  }`}>
                    {item.is_available
                      ? <><CheckCircle2 className="w-2.5 h-2.5" /> มีสินค้า</>
                      : <><XCircle className="w-2.5 h-2.5" /> หมด</>
                    }
                  </div>
                </div>

                {/* Body */}
                <div className="p-3">
                  <div className="flex items-start justify-between gap-1 mb-1">
                    <h3 className="font-semibold text-sm text-[#0F172A] leading-tight flex-1">{item.name}</h3>
                    <span className="font-extrabold text-[#F97316] text-sm shrink-0">
                      ฿{Number(item.price).toFixed(0)}
                    </span>
                  </div>
                  {item.categories && (
                    <span className="inline-block bg-[#FFF7ED] text-[#F97316] text-[10px] font-bold px-2 py-0.5 rounded-full mb-2">
                      {item.categories.name}
                    </span>
                  )}
                  <p className="text-xs text-[#94A3B8] line-clamp-2 min-h-[32px]">
                    {item.description || '–'}
                  </p>
                </div>

                {/* Actions */}
                <div className="px-3 pb-3 flex gap-2">
                  <button
                    id={`btn-toggle-avail-${item.id}`}
                    onClick={() => handleToggleAvailable(item)}
                    className={`flex-1 flex items-center justify-center gap-1 py-2 text-xs font-semibold rounded-xl transition-colors ${
                      item.is_available
                        ? 'bg-[#FEF2F2] text-[#991B1B] hover:bg-[#EF4444] hover:text-white'
                        : 'bg-[#ECFDF5] text-[#065F46] hover:bg-[#10B981] hover:text-white'
                    }`}
                  >
                    {item.is_available ? <><XCircle className="w-3 h-3" /> ปิดการขาย</> : <><CheckCircle2 className="w-3 h-3" /> เปิดการขาย</>}
                  </button>
                  <button
                    id={`btn-edit-menu-${item.id}`}
                    onClick={() => handleOpenEdit(item)}
                    className="w-9 h-9 flex items-center justify-center rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] text-[#475569] hover:border-[#F97316] hover:text-[#F97316] transition-colors"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                  </button>
                  <button
                    id={`btn-delete-menu-${item.id}`}
                    onClick={() => handleDelete(item.id, item.name)}
                    className="w-9 h-9 flex items-center justify-center rounded-xl bg-[#FEF2F2] text-[#EF4444] hover:bg-[#EF4444] hover:text-white transition-colors"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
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
                <UtensilsCrossed className="w-5 h-5 text-[#F97316]" />
                <h2 className="font-bold text-[#0F172A]">
                  {editTarget ? 'แก้ไขเมนู' : 'เพิ่มเมนูใหม่'}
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
            <form onSubmit={handleSubmit} className="p-5 space-y-4 max-h-[70vh] overflow-y-auto scroll-thin">

              <div>
                <label className="block text-sm font-semibold text-[#0F172A] mb-1.5">ชื่อเมนู *</label>
                <input
                  id="menu-item-name"
                  type="text"
                  required
                  value={form.name}
                  onChange={e => setForm(f => ({ ...f, name: e.target.value }))}
                  placeholder="เช่น ผัดไทยกุ้งสด"
                  className="input-field"
                />
              </div>

              <div>
                <label className="block text-sm font-semibold text-[#0F172A] mb-1.5">หมวดหมู่</label>
                <select
                  id="menu-item-category"
                  value={form.category_id}
                  onChange={e => setForm(f => ({ ...f, category_id: e.target.value ? Number(e.target.value) : '' }))}
                  className="input-field"
                >
                  <option value="">ไม่มีหมวดหมู่</option>
                  {categories.map(cat => (
                    <option key={cat.id} value={cat.id}>{cat.name}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-semibold text-[#0F172A] mb-1.5">ราคา (บาท) *</label>
                <input
                  id="menu-item-price"
                  type="number"
                  required
                  min="0"
                  step="0.01"
                  value={form.price}
                  onChange={e => setForm(f => ({ ...f, price: e.target.value }))}
                  placeholder="0.00"
                  className="input-field"
                />
              </div>

              <div>
                <label className="block text-sm font-semibold text-[#0F172A] mb-1.5">รายละเอียด</label>
                <textarea
                  id="menu-item-description"
                  value={form.description}
                  onChange={e => setForm(f => ({ ...f, description: e.target.value }))}
                  placeholder="คำอธิบายสั้นๆ เกี่ยวกับเมนูนี้"
                  rows={3}
                  className="input-field resize-none pt-3"
                  style={{ height: 'auto', minHeight: '80px' }}
                />
              </div>

              <div className="flex items-center gap-3 bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl p-3">
                <label className="flex items-center gap-3 cursor-pointer w-full">
                  <div
                    onClick={() => setForm(f => ({ ...f, is_available: !f.is_available }))}
                    className={`relative w-11 h-6 rounded-full transition-all cursor-pointer shrink-0 ${
                      form.is_available ? 'bg-[#10B981]' : 'bg-[#CBD5E1]'
                    }`}
                  >
                    <div className={`absolute top-0.5 left-0.5 w-5 h-5 bg-white rounded-full shadow transition-transform ${
                      form.is_available ? 'translate-x-5' : 'translate-x-0'
                    }`} />
                  </div>
                  <span className="text-sm font-semibold text-[#0F172A]">
                    {form.is_available ? 'เปิดการขาย' : 'ปิดการขาย (หมด)'}
                  </span>
                </label>
              </div>

              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="btn btn-secondary flex-1 text-sm"
                >
                  ยกเลิก
                </button>
                <button
                  id="btn-submit-menu-item"
                  type="submit"
                  disabled={submitting}
                  className="btn btn-primary flex-1 text-sm"
                >
                  {submitting
                    ? <Loader2 className="w-4 h-4 animate-spin" />
                    : (editTarget ? 'บันทึกการแก้ไข' : 'เพิ่มเมนู')
                  }
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
