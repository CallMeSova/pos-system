'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { authService } from '../../services/auth.service';
import { tableService, Table } from '../../services/table.service';
import { menuService, Category, MenuItem } from '../../services/menu.service';
import { orderService } from '../../services/order.service';
import { useCartStore } from '../../store/use-cart-store';
import {
  LogOut, Search, Plus, Minus, Trash2, RefreshCw,
  ShoppingCart, Send, X, LayoutGrid, UtensilsCrossed, ClipboardList
} from 'lucide-react';

type TabType = 'tables' | 'menu' | 'cart';

export default function WaiterPage() {
  const router = useRouter();

  const [currentUser, setCurrentUser] = useState<any>(null);
  const [tables, setTables] = useState<Table[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [menuItems, setMenuItems] = useState<MenuItem[]>([]);
  const [filteredItems, setFilteredItems] = useState<MenuItem[]>([]);

  const [selectedTable, setSelectedTable] = useState<Table | null>(null);
  const [activeCategory, setActiveCategory] = useState<number | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeTab, setActiveTab] = useState<TabType>('tables');

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const {
    items: cartItems,
    addItem,
    removeItem,
    updateQuantity,
    updateInstructions,
    clearCart,
    getCartTotal,
    setTable: setStoreTable
  } = useCartStore();

  useEffect(() => {
    const user = authService.getCurrentUser();
    if (!user) { router.push('/login'); return; }
    setCurrentUser(user);
    loadData();
  }, []);

  const loadData = async () => {
    setLoading(true);
    try {
      const [allTables, allCategories, allMenuItems] = await Promise.all([
        tableService.getTables(),
        menuService.getCategories(),
        menuService.getMenuItems(undefined, true),
      ]);
      setTables(allTables);
      setCategories(allCategories);
      setMenuItems(allMenuItems);
      setFilteredItems(allMenuItems);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let items = menuItems;
    if (activeCategory !== null) items = items.filter(i => i.category_id === activeCategory);
    if (searchQuery) items = items.filter(i => i.name.toLowerCase().includes(searchQuery.toLowerCase()));
    setFilteredItems(items);
  }, [activeCategory, searchQuery, menuItems]);

  const handleSelectTable = (table: Table) => {
    setSelectedTable(table);
    setStoreTable(table.id);
    clearCart();
    setActiveTab('menu');
  };

  const handleClearTable = () => {
    setSelectedTable(null);
    setStoreTable(null);
    clearCart();
    setActiveTab('tables');
    loadData();
  };

  const handleSubmitOrder = async () => {
    if (!selectedTable || cartItems.length === 0) return;
    setSubmitting(true);
    try {
      const order = await orderService.createOrder(selectedTable.id, currentUser?.id || null);
      await Promise.all(
        cartItems.map(item =>
          orderService.createOrderItem(order.id, item.menuItem.id, item.quantity, item.menuItem.price, item.specialInstructions || null)
        )
      );
      await orderService.updateOrderStatus(order.id, 'pending', getCartTotal());
      await tableService.updateTableStatus(selectedTable.id, 'occupied');
      alert('ส่งออเดอร์เข้าครัวเรียบร้อยแล้ว!');
      handleClearTable();
    } catch (err) {
      alert('ส่งออเดอร์ไม่สำเร็จ กรุณาลองใหม่');
    } finally {
      setSubmitting(false);
    }
  };

  const totalQty = cartItems.reduce((t, i) => t + i.quantity, 0);

  const tableStatus = (status: string) => {
    if (status === 'occupied') return { bg: '#FEF2F2', border: '#FCA5A5', dot: '#EF4444', text: '#991B1B', label: 'มีลูกค้า' };
    if (status === 'reserved') return { bg: '#FFFBEB', border: '#FCD34D', dot: '#F59E0B', text: '#92400E', label: 'จอง' };
    return { bg: '#ECFDF5', border: '#6EE7B7', dot: '#10B981', text: '#065F46', label: 'ว่าง' };
  };

  return (
    <div className="flex flex-col h-screen bg-[#F8FAFC] max-w-md mx-auto relative shadow-xl overflow-hidden">

      {/* ── Header ── */}
      <header className="bg-white border-b border-[#E2E8F0] px-4 py-3 flex items-center justify-between shrink-0">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 bg-[#F97316] text-white rounded-lg flex items-center justify-center">
            <ClipboardList className="w-4 h-4" />
          </div>
          <div>
            <p className="font-bold text-[#0F172A] text-sm leading-none">Waiter App</p>
            {selectedTable && (
              <p className="text-[10px] text-[#F97316] font-semibold leading-tight mt-0.5">
                โต๊ะ {selectedTable.table_number} ที่เลือกอยู่
              </p>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2">
          <span className="text-xs text-[#475569] font-medium hidden sm:block">{currentUser?.name}</span>
          <button
            id="btn-waiter-logout"
            onClick={() => { authService.logout(); router.push('/login'); }}
            className="w-9 h-9 flex items-center justify-center rounded-lg text-[#94A3B8] hover:bg-[#FEF2F2] hover:text-[#EF4444] transition-colors"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </header>

      {/* ── Body ── */}
      <div className="flex-1 overflow-y-auto scroll-thin">

        {loading ? (
          <div className="h-full flex items-center justify-center">
            <RefreshCw className="w-7 h-7 animate-spin text-[#F97316]" />
          </div>

        /* ── Tables Tab ── */
        ) : activeTab === 'tables' ? (
          <div className="p-4">
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-bold text-[#0F172A]">เลือกโต๊ะ</h2>
              <button onClick={loadData} className="w-9 h-9 flex items-center justify-center rounded-xl bg-white border border-[#E2E8F0] text-[#94A3B8] hover:text-[#475569]">
                <RefreshCw className="w-4 h-4" />
              </button>
            </div>
            <div className="grid grid-cols-3 gap-3">
              {tables.map(table => {
                const cfg = tableStatus(table.status);
                return (
                  <button
                    key={table.id}
                    id={`waiter-table-${table.id}`}
                    onClick={() => handleSelectTable(table)}
                    className="rounded-xl border-2 p-3 flex flex-col items-center justify-center text-center transition-all active:scale-95 hover:shadow-md"
                    style={{ background: cfg.bg, borderColor: cfg.border, minHeight: '76px' }}
                  >
                    <span className="text-xl font-extrabold" style={{ color: cfg.text }}>
                      {table.table_number}
                    </span>
                    <div className="flex items-center gap-1 mt-1">
                      <div className="w-1.5 h-1.5 rounded-full" style={{ background: cfg.dot }} />
                      <span className="text-[9px] font-bold" style={{ color: cfg.text }}>{cfg.label}</span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

        /* ── Menu Tab ── */
        ) : activeTab === 'menu' ? (
          <div className="p-4">
            {/* Search */}
            <div className="relative mb-3">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#94A3B8]" />
              <input
                id="waiter-menu-search"
                type="text"
                placeholder="ค้นหาเมนู..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="input-field pl-9 text-sm"
              />
            </div>

            {/* Categories */}
            <div className="flex gap-2 overflow-x-auto pb-2 scroll-thin mb-3">
              <button
                onClick={() => setActiveCategory(null)}
                className={`px-3.5 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap shrink-0 transition-all ${
                  activeCategory === null ? 'bg-[#F97316] text-white' : 'bg-white border border-[#E2E8F0] text-[#475569]'
                }`}
              >
                ทั้งหมด
              </button>
              {categories.map(cat => (
                <button
                  key={cat.id}
                  onClick={() => setActiveCategory(cat.id)}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap shrink-0 transition-all ${
                    activeCategory === cat.id ? 'bg-[#F97316] text-white' : 'bg-white border border-[#E2E8F0] text-[#475569]'
                  }`}
                >
                  {cat.name}
                </button>
              ))}
            </div>

            {/* Menu Items */}
            <div className="space-y-2">
              {filteredItems.map(item => {
                const inCart = cartItems.find(c => c.menuItem.id === item.id);
                return (
                  <div
                    key={item.id}
                    className="bg-white border border-[#E2E8F0] rounded-xl p-3 flex items-center gap-3"
                  >
                    {item.image_url && (
                      <div className="w-14 h-14 rounded-xl overflow-hidden shrink-0 bg-[#F1F5F9]">
                        <img src={item.image_url} alt={item.name} className="w-full h-full object-cover" />
                      </div>
                    )}
                    <div className="flex-1 min-w-0">
                      <p className="font-semibold text-sm text-[#0F172A] line-clamp-1">{item.name}</p>
                      <p className="font-bold text-sm text-[#F97316]">฿{Number(item.price).toFixed(0)}</p>
                    </div>

                    {inCart ? (
                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          onClick={() => updateQuantity(item.id, inCart.quantity - 1)}
                          className="w-8 h-8 rounded-lg border border-[#E2E8F0] bg-white flex items-center justify-center text-[#475569] hover:border-[#F97316] hover:text-[#F97316] transition-colors"
                        >
                          <Minus className="w-3 h-3" />
                        </button>
                        <span className="font-bold text-sm text-[#F97316] w-6 text-center">{inCart.quantity}</span>
                        <button
                          onClick={() => addItem(item)}
                          className="w-8 h-8 rounded-lg bg-[#F97316] flex items-center justify-center text-white"
                        >
                          <Plus className="w-3 h-3" />
                        </button>
                      </div>
                    ) : (
                      <button
                        onClick={() => addItem(item)}
                        className="w-10 h-10 shrink-0 rounded-xl bg-[#FFF7ED] flex items-center justify-center text-[#F97316] hover:bg-[#F97316] hover:text-white transition-colors"
                      >
                        <Plus className="w-5 h-5" />
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

        /* ── Cart Tab ── */
        ) : (
          <div className="p-4 flex flex-col min-h-full">
            {cartItems.length === 0 ? (
              <div className="flex-1 flex flex-col items-center justify-center text-[#94A3B8] py-12">
                <ShoppingCart className="w-12 h-12 mb-3 text-[#E2E8F0]" />
                <p className="text-sm font-medium">ตะกร้าว่างเปล่า</p>
                <button
                  onClick={() => setActiveTab('menu')}
                  className="mt-4 btn btn-primary text-sm"
                >
                  เลือกเมนูอาหาร
                </button>
              </div>
            ) : (
              <>
                <div className="flex items-center justify-between mb-4">
                  <p className="font-bold text-[#0F172A]">
                    ออเดอร์ โต๊ะ {selectedTable?.table_number}
                  </p>
                  <button
                    onClick={() => { clearCart(); }}
                    className="text-xs text-[#94A3B8] hover:text-[#EF4444] flex items-center gap-1 transition-colors"
                  >
                    <X className="w-3.5 h-3.5" /> ล้างตะกร้า
                  </button>
                </div>

                <div className="space-y-3 flex-1">
                  {cartItems.map(item => (
                    <div key={item.menuItem.id} className="bg-white border border-[#E2E8F0] rounded-xl p-3 space-y-2">
                      <div className="flex justify-between items-start">
                        <div className="flex-1 min-w-0">
                          <p className="font-semibold text-sm text-[#0F172A] line-clamp-1">{item.menuItem.name}</p>
                          <p className="text-xs text-[#94A3B8]">฿{item.menuItem.price.toFixed(0)} / จาน</p>
                        </div>
                        <button
                          onClick={() => removeItem(item.menuItem.id)}
                          className="w-7 h-7 flex items-center justify-center rounded-lg text-[#CBD5E1] hover:text-[#EF4444] hover:bg-[#FEF2F2] transition-colors ml-2"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <button
                            onClick={() => updateQuantity(item.menuItem.id, item.quantity - 1)}
                            className="w-8 h-8 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] flex items-center justify-center text-[#475569]"
                          >
                            <Minus className="w-3 h-3" />
                          </button>
                          <span className="font-bold text-sm w-6 text-center">{item.quantity}</span>
                          <button
                            onClick={() => updateQuantity(item.menuItem.id, item.quantity + 1)}
                            className="w-8 h-8 rounded-lg bg-[#F97316] flex items-center justify-center text-white"
                          >
                            <Plus className="w-3 h-3" />
                          </button>
                        </div>
                        <span className="font-bold text-sm text-[#0F172A]">
                          ฿{(item.menuItem.price * item.quantity).toFixed(0)}
                        </span>
                      </div>

                      <input
                        type="text"
                        placeholder="หมายเหตุ เช่น ไม่เผ็ด, ไม่ใส่ผัก..."
                        value={item.specialInstructions}
                        onChange={(e) => updateInstructions(item.menuItem.id, e.target.value)}
                        className="w-full px-3 py-1.5 text-xs rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] placeholder-[#CBD5E1] focus:outline-none focus:ring-1 focus:ring-[#F97316]"
                      />
                    </div>
                  ))}
                </div>

                {/* Summary & Submit */}
                <div className="mt-4 pt-4 border-t border-[#E2E8F0] space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-[#475569]">ยอดรวมออเดอร์</span>
                    <span className="text-xl font-extrabold text-[#F97316]">฿{getCartTotal().toFixed(2)}</span>
                  </div>
                  <button
                    id="btn-waiter-submit"
                    onClick={handleSubmitOrder}
                    disabled={submitting}
                    className="btn btn-primary w-full"
                  >
                    {submitting ? (
                      <RefreshCw className="w-4 h-4 animate-spin" />
                    ) : (
                      <>
                        <Send className="w-4 h-4" />
                        ส่งออเดอร์เข้าครัว
                      </>
                    )}
                  </button>
                </div>
              </>
            )}
          </div>
        )}
      </div>

      {/* ── Bottom Tab Bar ── */}
      <nav className="bg-white border-t border-[#E2E8F0] shrink-0 flex items-stretch">
        {/* Tables */}
        <button
          id="tab-tables"
          onClick={() => setActiveTab('tables')}
          className={`flex-1 flex flex-col items-center justify-center py-3 gap-1 transition-colors ${
            activeTab === 'tables' ? 'text-[#F97316]' : 'text-[#94A3B8]'
          }`}
        >
          <LayoutGrid className="w-5 h-5" />
          <span className="text-[10px] font-semibold">โต๊ะ</span>
        </button>

        {/* Menu */}
        <button
          id="tab-menu"
          onClick={() => { if (selectedTable) setActiveTab('menu'); }}
          disabled={!selectedTable}
          className={`flex-1 flex flex-col items-center justify-center py-3 gap-1 transition-colors ${
            activeTab === 'menu' ? 'text-[#F97316]' : selectedTable ? 'text-[#94A3B8]' : 'text-[#E2E8F0]'
          }`}
        >
          <UtensilsCrossed className="w-5 h-5" />
          <span className="text-[10px] font-semibold">เมนู</span>
        </button>

        {/* Cart */}
        <button
          id="tab-cart"
          onClick={() => { if (selectedTable) setActiveTab('cart'); }}
          disabled={!selectedTable}
          className={`flex-1 flex flex-col items-center justify-center py-3 gap-1 transition-colors relative ${
            activeTab === 'cart' ? 'text-[#F97316]' : selectedTable ? 'text-[#94A3B8]' : 'text-[#E2E8F0]'
          }`}
        >
          <div className="relative">
            <ShoppingCart className="w-5 h-5" />
            {totalQty > 0 && (
              <span className="absolute -top-1.5 -right-1.5 w-4 h-4 bg-[#F97316] text-white text-[9px] font-black rounded-full flex items-center justify-center">
                {totalQty}
              </span>
            )}
          </div>
          <span className="text-[10px] font-semibold">ตะกร้า</span>
        </button>
      </nav>
    </div>
  );
}
