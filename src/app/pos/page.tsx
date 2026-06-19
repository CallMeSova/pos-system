'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { authService } from '../../services/auth.service';
import { tableService, Table } from '../../services/table.service';
import { menuService, Category, MenuItem } from '../../services/menu.service';
import { orderService, Order } from '../../services/order.service';
import { useCartStore } from '../../store/use-cart-store';
import {
  LogOut, User, Search, ShoppingCart, Plus, Minus, Trash2,
  ArrowLeft, RefreshCw, AlertTriangle, CheckCircle2, Utensils,
  ChevronRight, X
} from 'lucide-react';

export default function PosPage() {
  const router = useRouter();

  // Auth
  const [currentUser, setCurrentUser] = useState<any>(null);

  // Data
  const [tables, setTables] = useState<Table[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [menuItems, setMenuItems] = useState<MenuItem[]>([]);
  const [filteredItems, setFilteredItems] = useState<MenuItem[]>([]);

  // Selection
  const [selectedTable, setSelectedTable] = useState<Table | null>(null);
  const [activeCategory, setActiveCategory] = useState<number | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeOrder, setActiveOrder] = useState<Order | null>(null);

  // UI
  const [loading, setLoading] = useState(true);
  const [submittingOrder, setSubmittingOrder] = useState(false);
  const [error, setError] = useState('');
  const [showCart, setShowCart] = useState(false); // mobile cart drawer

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
    loadInitialData();
  }, []);

  const loadInitialData = async () => {
    setLoading(true);
    setError('');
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
    } catch (err: any) {
      setError('ไม่สามารถโหลดข้อมูลได้ กรุณาลองใหม่อีกครั้ง');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let items = menuItems;
    if (activeCategory !== null) items = items.filter(i => i.category_id === activeCategory);
    if (searchQuery) items = items.filter(i =>
      i.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      i.description?.toLowerCase().includes(searchQuery.toLowerCase())
    );
    setFilteredItems(items);
  }, [activeCategory, searchQuery, menuItems]);

  const handleLogout = () => { authService.logout(); router.push('/login'); };

  const handleSelectTable = async (table: Table) => {
    setSelectedTable(table);
    setStoreTable(table.id);
    clearCart();
    setActiveOrder(null);

    if (table.status === 'occupied') {
      try {
        const [pending, cooking, served] = await Promise.all([
          orderService.getOrders('pending', table.id),
          orderService.getOrders('cooking', table.id),
          orderService.getOrders('served', table.id),
        ]);
        const orders = [...pending, ...cooking, ...served];
        if (orders.length > 0) {
          const currentOrder = orders[0];
          setActiveOrder(currentOrder);
          const orderItems = await orderService.getOrderItems(currentOrder.id);
          orderItems.forEach(item => {
            addItem({
              id: item.menu_item_id,
              name: item.menu_items?.name || 'Unknown',
              price: Number(item.price),
              category_id: 0,
              description: '',
              is_available: true
            }, item.quantity, item.special_instructions || '');
          });
        }
      } catch (err) {
        console.error('Failed to load existing order', err);
      }
    }
  };

  const handleBackToTables = () => {
    setSelectedTable(null);
    setStoreTable(null);
    clearCart();
    setActiveOrder(null);
    setShowCart(false);
    loadInitialData();
  };

  const handleSubmitOrder = async () => {
    if (!selectedTable || cartItems.length === 0) return;
    setSubmittingOrder(true);
    try {
      let orderId: number;
      if (activeOrder) {
        orderId = activeOrder.id;
        const oldItems = await orderService.getOrderItems(orderId);
        await Promise.all(oldItems.map(item => orderService.deleteOrderItem(item.id)));
      } else {
        const newOrder = await orderService.createOrder(selectedTable.id, currentUser?.id || null);
        orderId = newOrder.id;
        await tableService.updateTableStatus(selectedTable.id, 'occupied');
      }
      await Promise.all(
        cartItems.map(item =>
          orderService.createOrderItem(orderId, item.menuItem.id, item.quantity, item.menuItem.price, item.specialInstructions || null)
        )
      );
      await orderService.updateOrderStatus(orderId, 'pending', getCartTotal());
      alert(activeOrder ? 'อัปเดตออเดอร์เรียบร้อยแล้ว!' : 'ส่งออเดอร์เข้าครัวสำเร็จ!');
      handleBackToTables();
    } catch (err) {
      alert('เกิดข้อผิดพลาดในการส่งออเดอร์');
    } finally {
      setSubmittingOrder(false);
    }
  };

  const handleGoToCheckout = () => {
    if (!selectedTable) return;
    if (activeOrder) {
      router.push(`/pos/checkout?orderId=${activeOrder.id}&tableId=${selectedTable.id}`);
    } else {
      alert('กรุณากดสั่งอาหารก่อนทำการเช็คบิล!');
    }
  };

  const totalQty = cartItems.reduce((t, i) => t + i.quantity, 0);

  /* ---- Table status helpers ---- */
  const tableStatusConfig = (status: string) => {
    if (status === 'occupied') return { bg: '#FEF2F2', border: '#FCA5A5', text: '#991B1B', label: 'มีลูกค้า', dot: '#EF4444' };
    if (status === 'reserved') return { bg: '#FFFBEB', border: '#FCD34D', text: '#92400E', label: 'จอง', dot: '#F59E0B' };
    return { bg: '#ECFDF5', border: '#6EE7B7', text: '#065F46', label: 'ว่าง', dot: '#10B981' };
  };

  return (
    <div className="flex flex-col h-screen bg-[#F8FAFC]">

      {/* ── Header ── */}
      <header className="h-14 bg-white border-b border-[#E2E8F0] flex items-center justify-between px-4 shrink-0 shadow-sm z-20">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 bg-[#F97316] text-white rounded-lg flex items-center justify-center">
            <Utensils className="w-4 h-4" />
          </div>
          <span className="font-bold text-[#0F172A] text-sm">POS แคชเชียร์</span>
        </div>

        <div className="flex items-center gap-3">
          <div className="hidden sm:flex items-center gap-1.5 text-sm text-[#475569]">
            <User className="w-4 h-4 text-[#F97316]" />
            <span className="font-medium">{currentUser?.name}</span>
          </div>
          <button
            id="btn-logout"
            onClick={handleLogout}
            className="flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-[#EF4444] bg-[#FEF2F2] hover:bg-[#EF4444] hover:text-white rounded-lg transition-colors"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">ออกระบบ</span>
          </button>
        </div>
      </header>

      {/* ── Main Content ── */}
      <div className="flex flex-1 overflow-hidden">

        {/* Left: Table / Menu */}
        <main className="flex-1 overflow-y-auto scroll-thin p-4 lg:p-6 flex flex-col">

          {/* ── Loading ── */}
          {loading ? (
            <div className="flex-1 flex flex-col items-center justify-center text-[#94A3B8]">
              <RefreshCw className="w-8 h-8 animate-spin text-[#F97316] mb-3" />
              <p className="text-sm font-medium">กำลังโหลดข้อมูล...</p>
            </div>

          /* ── Error ── */
          ) : error ? (
            <div className="flex-1 flex flex-col items-center justify-center gap-4">
              <AlertTriangle className="w-12 h-12 text-[#F59E0B]" />
              <p className="text-sm font-semibold text-[#475569] text-center">{error}</p>
              <button onClick={loadInitialData} className="btn btn-primary text-sm px-5">
                <RefreshCw className="w-4 h-4" /> โหลดใหม่
              </button>
            </div>

          /* ── Table Grid ── */
          ) : !selectedTable ? (
            <div className="flex flex-col flex-1">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h2 className="text-lg font-bold text-[#0F172A]">เลือกโต๊ะอาหาร</h2>
                  <p className="text-xs text-[#94A3B8]">แตะโต๊ะที่ต้องการรับออเดอร์</p>
                </div>
                <button
                  id="btn-refresh-tables"
                  onClick={loadInitialData}
                  className="w-10 h-10 rounded-xl bg-white border border-[#E2E8F0] flex items-center justify-center text-[#94A3B8] hover:text-[#475569] hover:border-[#CBD5E1] transition-colors"
                  title="รีเฟรช"
                >
                  <RefreshCw className="w-4 h-4" />
                </button>
              </div>

              <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6 xl:grid-cols-8 gap-3">
                {tables.map(table => {
                  const cfg = tableStatusConfig(table.status);
                  return (
                    <button
                      key={table.id}
                      id={`table-${table.id}`}
                      onClick={() => handleSelectTable(table)}
                      className="rounded-xl border-2 p-3 flex flex-col items-center justify-center text-center cursor-pointer transition-all duration-150 active:scale-95 hover:shadow-md"
                      style={{
                        background: cfg.bg,
                        borderColor: cfg.border,
                        minHeight: '80px',
                      }}
                    >
                      <span className="text-xl font-extrabold" style={{ color: cfg.text }}>
                        {table.table_number}
                      </span>
                      <div className="flex items-center gap-1 mt-1">
                        <div className="w-1.5 h-1.5 rounded-full" style={{ background: cfg.dot }} />
                        <span className="text-[9px] font-bold uppercase tracking-wide" style={{ color: cfg.text }}>
                          {cfg.label}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

          /* ── Menu Catalog ── */
          ) : (
            <div className="flex flex-col flex-1">

              {/* Nav */}
              <div className="flex items-center gap-3 mb-4">
                <button
                  id="btn-back-tables"
                  onClick={handleBackToTables}
                  className="w-10 h-10 rounded-xl bg-white border border-[#E2E8F0] flex items-center justify-center text-[#475569] hover:border-[#CBD5E1] transition-colors shrink-0"
                >
                  <ArrowLeft className="w-4 h-4" />
                </button>
                <div className="flex-1">
                  <h2 className="font-bold text-[#0F172A] text-base leading-tight">
                    โต๊ะ {selectedTable.table_number}
                  </h2>
                  <p className="text-xs text-[#94A3B8]">
                    {activeOrder ? `ออเดอร์ #${activeOrder.id} (กำลังปรุง)` : 'รายการใหม่'}
                  </p>
                </div>

                {/* Search */}
                <div className="relative w-44 sm:w-56">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#94A3B8]" />
                  <input
                    id="menu-search"
                    type="text"
                    placeholder="ค้นหาเมนู..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="input-field pl-9 text-sm min-h-[40px]"
                  />
                </div>
              </div>

              {/* Category tabs */}
              <div className="flex gap-2 overflow-x-auto pb-2 scroll-thin mb-4">
                <button
                  onClick={() => setActiveCategory(null)}
                  className={`px-4 py-2 rounded-full text-sm font-semibold whitespace-nowrap transition-all shrink-0 ${
                    activeCategory === null
                      ? 'bg-[#F97316] text-white shadow-sm'
                      : 'bg-white border border-[#E2E8F0] text-[#475569] hover:border-[#CBD5E1]'
                  }`}
                >
                  ทั้งหมด
                </button>
                {categories.map(cat => (
                  <button
                    key={cat.id}
                    onClick={() => setActiveCategory(cat.id)}
                    className={`px-4 py-2 rounded-full text-sm font-semibold whitespace-nowrap transition-all shrink-0 ${
                      activeCategory === cat.id
                        ? 'bg-[#F97316] text-white shadow-sm'
                        : 'bg-white border border-[#E2E8F0] text-[#475569] hover:border-[#CBD5E1]'
                    }`}
                  >
                    {cat.name}
                  </button>
                ))}
              </div>

              {/* Menu items */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">
                {filteredItems.map(item => {
                  const inCart = cartItems.find(c => c.menuItem.id === item.id);
                  return (
                    <div
                      key={item.id}
                      className="bg-white border border-[#E2E8F0] rounded-xl overflow-hidden hover:shadow-md transition-shadow"
                    >
                      {item.image_url && (
                        <div className="h-28 bg-[#F1F5F9] overflow-hidden">
                          <img src={item.image_url} alt={item.name} className="w-full h-full object-cover" />
                        </div>
                      )}
                      <div className="p-3">
                        <div className="flex items-start justify-between gap-1 mb-0.5">
                          <h3 className="font-semibold text-sm text-[#0F172A] line-clamp-1 flex-1">{item.name}</h3>
                          <span className="font-bold text-[#F97316] text-sm shrink-0">
                            ฿{Number(item.price).toFixed(0)}
                          </span>
                        </div>
                        <p className="text-xs text-[#94A3B8] line-clamp-1 mb-3">
                          {item.description || '–'}
                        </p>

                        {inCart ? (
                          <div className="flex items-center justify-between bg-[#FFF7ED] rounded-lg px-2 py-1">
                            <button
                              onClick={() => updateQuantity(item.id, inCart.quantity - 1)}
                              className="w-7 h-7 rounded-lg bg-white border border-[#E2E8F0] flex items-center justify-center text-[#475569] hover:bg-[#F97316] hover:text-white hover:border-[#F97316] transition-colors"
                            >
                              <Minus className="w-3 h-3" />
                            </button>
                            <span className="font-bold text-sm text-[#F97316] w-6 text-center">
                              {inCart.quantity}
                            </span>
                            <button
                              onClick={() => addItem(item)}
                              className="w-7 h-7 rounded-lg bg-[#F97316] flex items-center justify-center text-white hover:bg-[#EA6C0A] transition-colors"
                            >
                              <Plus className="w-3 h-3" />
                            </button>
                          </div>
                        ) : (
                          <button
                            onClick={() => addItem(item)}
                            className="w-full flex items-center justify-center gap-1.5 py-2 bg-[#FFF7ED] hover:bg-[#F97316] text-[#F97316] hover:text-white rounded-lg text-xs font-semibold transition-all"
                          >
                            <Plus className="w-3.5 h-3.5" />
                            เพิ่มใส่ตะกร้า
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </main>

        {/* ── Right: Cart Sidebar (Desktop lg+) ── */}
        {selectedTable && (
          <aside className="hidden lg:flex w-80 xl:w-96 bg-white border-l border-[#E2E8F0] shrink-0 flex-col">
            <CartPanel
              selectedTable={selectedTable}
              cartItems={cartItems}
              activeOrder={activeOrder}
              getCartTotal={getCartTotal}
              updateQuantity={updateQuantity}
              updateInstructions={updateInstructions}
              removeItem={removeItem}
              submittingOrder={submittingOrder}
              handleSubmitOrder={handleSubmitOrder}
              handleGoToCheckout={handleGoToCheckout}
            />
          </aside>
        )}
      </div>

      {/* ── Mobile: Floating Cart Button ── */}
      {selectedTable && totalQty > 0 && (
        <button
          id="btn-mobile-cart"
          onClick={() => setShowCart(true)}
          className="lg:hidden fixed bottom-5 right-5 z-30 bg-[#F97316] text-white rounded-2xl shadow-lg px-5 py-3 flex items-center gap-3 hover:bg-[#EA6C0A] transition-colors active:scale-95"
        >
          <ShoppingCart className="w-5 h-5" />
          <span className="font-bold text-sm">ตะกร้า ({totalQty})</span>
          <span className="font-black">฿{getCartTotal().toFixed(0)}</span>
        </button>
      )}

      {/* ── Mobile: Cart Drawer ── */}
      {showCart && selectedTable && (
        <div className="lg:hidden fixed inset-0 z-40 flex flex-col justify-end bg-black/50 backdrop-blur-sm" onClick={() => setShowCart(false)}>
          <div
            className="bg-white rounded-t-3xl max-h-[85vh] flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-5 pt-4 pb-3 border-b border-[#E2E8F0]">
              <div className="flex items-center gap-2">
                <ShoppingCart className="w-5 h-5 text-[#F97316]" />
                <span className="font-bold text-[#0F172A]">ตะกร้าสินค้า</span>
                <span className="badge badge-reserved ml-1">โต๊ะ {selectedTable.table_number}</span>
              </div>
              <button onClick={() => setShowCart(false)} className="w-8 h-8 flex items-center justify-center rounded-lg text-[#94A3B8] hover:text-[#475569]">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto scroll-thin">
              <CartPanel
                selectedTable={selectedTable}
                cartItems={cartItems}
                activeOrder={activeOrder}
                getCartTotal={getCartTotal}
                updateQuantity={updateQuantity}
                updateInstructions={updateInstructions}
                removeItem={removeItem}
                submittingOrder={submittingOrder}
                handleSubmitOrder={handleSubmitOrder}
                handleGoToCheckout={handleGoToCheckout}
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

/* ───────── Cart Panel Component ───────── */
function CartPanel({
  selectedTable,
  cartItems,
  activeOrder,
  getCartTotal,
  updateQuantity,
  updateInstructions,
  removeItem,
  submittingOrder,
  handleSubmitOrder,
  handleGoToCheckout,
}: {
  selectedTable: Table;
  cartItems: any[];
  activeOrder: Order | null;
  getCartTotal: () => number;
  updateQuantity: (id: number, qty: number) => void;
  updateInstructions: (id: number, note: string) => void;
  removeItem: (id: number) => void;
  submittingOrder: boolean;
  handleSubmitOrder: () => void;
  handleGoToCheckout: () => void;
}) {
  return (
    <>
      {/* Header */}
      <div className="hidden lg:flex items-center justify-between px-5 pt-4 pb-3 border-b border-[#E2E8F0]">
        <div className="flex items-center gap-2">
          <ShoppingCart className="w-5 h-5 text-[#F97316]" />
          <span className="font-bold text-[#0F172A]">ตะกร้า</span>
        </div>
        <span className="badge badge-reserved">โต๊ะ {selectedTable.table_number}</span>
      </div>

      {/* Items */}
      <div className="flex-1 overflow-y-auto scroll-thin p-4 space-y-3">
        {cartItems.length === 0 ? (
          <div className="h-40 flex flex-col items-center justify-center text-[#94A3B8] text-center">
            <ShoppingCart className="w-10 h-10 mb-2 text-[#E2E8F0]" />
            <p className="text-sm font-medium">ตะกร้าว่างเปล่า</p>
            <p className="text-xs mt-1">เพิ่มรายการอาหารจากเมนูด้านซ้าย</p>
          </div>
        ) : (
          cartItems.map((item, idx) => (
            <div
              key={`${item.menuItem.id}-${idx}`}
              className="bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl p-3 space-y-2"
            >
              <div className="flex items-start justify-between">
                <div className="flex-1 min-w-0">
                  <p className="font-semibold text-sm text-[#0F172A] line-clamp-1">{item.menuItem.name}</p>
                  <p className="text-xs text-[#94A3B8]">฿{item.menuItem.price.toFixed(0)} / จาน</p>
                </div>
                <button
                  onClick={() => removeItem(item.menuItem.id)}
                  className="w-7 h-7 flex items-center justify-center rounded-lg text-[#CBD5E1] hover:text-[#EF4444] hover:bg-[#FEF2F2] transition-colors ml-2 shrink-0"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>

              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => updateQuantity(item.menuItem.id, item.quantity - 1)}
                    className="w-7 h-7 rounded-lg border border-[#E2E8F0] bg-white flex items-center justify-center text-[#475569] hover:border-[#F97316] hover:text-[#F97316] transition-colors"
                  >
                    <Minus className="w-3 h-3" />
                  </button>
                  <span className="font-bold text-sm text-[#0F172A] w-5 text-center">{item.quantity}</span>
                  <button
                    onClick={() => updateQuantity(item.menuItem.id, item.quantity + 1)}
                    className="w-7 h-7 rounded-lg bg-[#F97316] flex items-center justify-center text-white hover:bg-[#EA6C0A] transition-colors"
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
                placeholder="หมายเหตุ (เช่น ไม่เผ็ด, ไม่ใส่หอม)"
                value={item.specialInstructions}
                onChange={(e) => updateInstructions(item.menuItem.id, e.target.value)}
                className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-[#E2E8F0] bg-white placeholder-[#CBD5E1] focus:outline-none focus:ring-1 focus:ring-[#F97316] focus:border-[#F97316]"
              />
            </div>
          ))
        )}
      </div>

      {/* Footer */}
      {cartItems.length > 0 && (
        <div className="p-4 border-t border-[#E2E8F0] space-y-3 bg-white">
          <div className="flex items-center justify-between">
            <span className="text-sm text-[#475569] font-medium">ยอดรวม</span>
            <span className="text-xl font-extrabold text-[#F97316]">฿{getCartTotal().toFixed(2)}</span>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <button
              id="btn-submit-order"
              onClick={handleSubmitOrder}
              disabled={submittingOrder}
              className="btn btn-secondary text-sm"
            >
              {submittingOrder ? (
                <RefreshCw className="w-4 h-4 animate-spin" />
              ) : (
                <>
                  <CheckCircle2 className="w-4 h-4 text-[#10B981]" />
                  {activeOrder ? 'อัปเดตครัว' : 'ส่งออเดอร์'}
                </>
              )}
            </button>
            <button
              id="btn-checkout"
              onClick={handleGoToCheckout}
              disabled={!activeOrder}
              className="btn btn-primary text-sm"
            >
              <ChevronRight className="w-4 h-4" />
              เช็คบิล
            </button>
          </div>
        </div>
      )}
    </>
  );
}
