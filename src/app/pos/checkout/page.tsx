'use client';

import React, { Suspense, useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { tableService, Table } from '../../../services/table.service';
import { orderService, Order, OrderItem } from '../../../services/order.service';
import {
  ArrowLeft, CreditCard, DollarSign, QrCode, FileText,
  CheckCircle2, Loader2, Printer
} from 'lucide-react';

function CheckoutContent() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const orderId = Number(searchParams.get('orderId'));
  const tableId = Number(searchParams.get('tableId'));

  const [order, setOrder] = useState<Order | null>(null);
  const [orderItems, setOrderItems] = useState<OrderItem[]>([]);
  const [table, setTable] = useState<Table | null>(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const [paymentMethod, setPaymentMethod] = useState<'cash' | 'credit_card' | 'promptpay'>('cash');
  const [cashReceived, setCashReceived] = useState('');
  const [changeDue, setChangeDue] = useState(0);
  const [receiptPrinted, setReceiptPrinted] = useState(false);
  const [paymentDone, setPaymentDone] = useState(false);

  useEffect(() => {
    if (!orderId || !tableId) { router.push('/pos'); return; }
    loadData();
  }, [orderId, tableId]);

  const loadData = async () => {
    setLoading(true);
    try {
      const [ord, items, tbl] = await Promise.all([
        orderService.getOrderById(orderId),
        orderService.getOrderItems(orderId),
        tableService.getTableById(tableId),
      ]);
      setOrder(ord);
      setOrderItems(items);
      setTable(tbl);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (paymentMethod !== 'cash' || !order) { setChangeDue(0); return; }
    const cash = parseFloat(cashReceived) || 0;
    const due = cash - order.total_amount;
    setChangeDue(due > 0 ? due : 0);
  }, [cashReceived, paymentMethod, order]);

  const handleProcessPayment = async () => {
    if (!order) return;
    if (paymentMethod === 'cash') {
      const cash = parseFloat(cashReceived) || 0;
      if (cash < order.total_amount) {
        alert('เงินสดที่รับมาไม่เพียงพอ!');
        return;
      }
    }
    setSubmitting(true);
    try {
      const payment = await orderService.createPayment(orderId, order.total_amount, paymentMethod);
      await orderService.updatePaymentStatus(payment.id, 'completed');
      await orderService.updateOrderStatus(orderId, 'completed');
      await tableService.updateTableStatus(tableId, 'available');
      setPaymentDone(true);
    } catch (err) {
      alert('เกิดข้อผิดพลาดในการประมวลผลการชำระเงิน');
    } finally {
      setSubmitting(false);
    }
  };

  const handlePrintReceipt = () => {
    setReceiptPrinted(true);
    setTimeout(() => alert('ส่งข้อมูลเข้าเครื่องพิมพ์เรียบร้อย!'), 300);
  };

  /* ── Loading ── */
  if (loading) {
    return (
      <div className="min-h-screen bg-[#F8FAFC] flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="w-8 h-8 animate-spin text-[#F97316] mx-auto mb-3" />
          <p className="text-sm text-[#475569] font-medium">กำลังโหลดข้อมูลบิล...</p>
        </div>
      </div>
    );
  }

  /* ── Payment Done ── */
  if (paymentDone) {
    return (
      <div className="min-h-screen bg-[#F8FAFC] flex items-center justify-center p-4">
        <div className="w-full max-w-sm bg-white border border-[#E2E8F0] rounded-2xl shadow-sm p-6 text-center">
          <div className="w-16 h-16 bg-[#ECFDF5] rounded-full flex items-center justify-center mx-auto mb-4">
            <CheckCircle2 className="w-9 h-9 text-[#10B981]" />
          </div>
          <h2 className="text-xl font-extrabold text-[#0F172A] mb-1">ชำระเงินสำเร็จ!</h2>
          <p className="text-sm text-[#475569] mb-5">
            โต๊ะ {table?.table_number} ปิดบิลเรียบร้อย สถานะโต๊ะกลับเป็นว่างแล้ว
          </p>

          <div className="bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl p-4 mb-5 text-left space-y-2.5">
            <div className="flex justify-between text-sm">
              <span className="text-[#475569]">เลขออเดอร์</span>
              <span className="font-semibold text-[#0F172A]">#{orderId}</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-[#475569]">ช่องทางชำระ</span>
              <span className="font-semibold text-[#0F172A] uppercase">{paymentMethod}</span>
            </div>
            <div className="flex justify-between text-sm border-t border-[#E2E8F0] pt-2.5">
              <span className="font-semibold text-[#0F172A]">ยอดรวม</span>
              <span className="font-extrabold text-[#F97316]">฿{order?.total_amount.toFixed(2)}</span>
            </div>
            {paymentMethod === 'cash' && changeDue > 0 && (
              <div className="flex justify-between text-sm">
                <span className="text-[#475569]">เงินทอน</span>
                <span className="font-semibold text-[#10B981]">฿{changeDue.toFixed(2)}</span>
              </div>
            )}
          </div>

          <div className="space-y-2.5">
            <button
              id="btn-print-receipt"
              onClick={handlePrintReceipt}
              className="btn btn-secondary w-full"
            >
              <Printer className="w-4 h-4" />
              {receiptPrinted ? 'พิมพ์ใบเสร็จอีกครั้ง' : 'พิมพ์ใบเสร็จ'}
            </button>
            <button
              id="btn-back-pos"
              onClick={() => router.push('/pos')}
              className="btn btn-primary w-full"
            >
              กลับหน้า POS
            </button>
          </div>
        </div>
      </div>
    );
  }

  const paymentOptions = [
    { value: 'cash' as const, label: 'เงินสด', icon: DollarSign },
    { value: 'promptpay' as const, label: 'พร้อมเพย์ QR', icon: QrCode },
    { value: 'credit_card' as const, label: 'บัตรเครดิต', icon: CreditCard },
  ];

  /* ── Main ── */
  return (
    <div className="min-h-screen bg-[#F8FAFC]">

      {/* Header */}
      <header className="bg-white border-b border-[#E2E8F0] px-4 py-3 flex items-center gap-3 sticky top-0 z-10 shadow-sm">
        <button
          id="btn-back-checkout"
          onClick={() => router.push('/pos')}
          className="w-10 h-10 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] flex items-center justify-center text-[#475569] hover:border-[#CBD5E1] transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
        </button>
        <div>
          <h1 className="font-bold text-[#0F172A] text-base leading-tight">เช็คบิลชำระเงิน</h1>
          <p className="text-xs text-[#94A3B8]">โต๊ะ {table?.table_number} · ออเดอร์ #{orderId}</p>
        </div>
      </header>

      <div className="max-w-2xl mx-auto p-4 pb-8 space-y-4">

        {/* Bill Summary */}
        <div className="bg-white border border-[#E2E8F0] rounded-2xl overflow-hidden">
          <div className="flex items-center gap-2 px-4 py-3 border-b border-[#E2E8F0]">
            <FileText className="w-4 h-4 text-[#F97316]" />
            <span className="font-semibold text-[#0F172A] text-sm">รายการอาหาร</span>
          </div>
          <div className="p-4 space-y-2.5 max-h-52 overflow-y-auto scroll-thin">
            {orderItems.map(item => (
              <div key={item.id} className="flex justify-between text-sm">
                <div>
                  <span className="font-medium text-[#0F172A]">{item.menu_items?.name}</span>
                  <span className="text-[#94A3B8] ml-2">× {item.quantity}</span>
                </div>
                <span className="font-semibold text-[#0F172A]">
                  ฿{(Number(item.price) * item.quantity).toFixed(2)}
                </span>
              </div>
            ))}
          </div>
          <div className="flex justify-between items-center px-4 py-3 bg-[#FFF7ED] border-t border-[#FED7AA]">
            <span className="font-semibold text-[#92400E] text-sm">ยอดรวมทั้งสิ้น</span>
            <span className="font-extrabold text-[#F97316] text-xl">฿{order?.total_amount.toFixed(2)}</span>
          </div>
        </div>

        {/* Payment Method */}
        <div className="bg-white border border-[#E2E8F0] rounded-2xl p-4">
          <p className="font-semibold text-[#0F172A] text-sm mb-3">เลือกช่องทางการชำระเงิน</p>
          <div className="grid grid-cols-3 gap-2.5">
            {paymentOptions.map(opt => {
              const Icon = opt.icon;
              const selected = paymentMethod === opt.value;
              return (
                <button
                  key={opt.value}
                  id={`payment-${opt.value}`}
                  onClick={() => setPaymentMethod(opt.value)}
                  className={`flex flex-col items-center gap-1.5 py-4 rounded-xl border-2 transition-all ${
                    selected
                      ? 'border-[#F97316] bg-[#FFF7ED] text-[#F97316]'
                      : 'border-[#E2E8F0] bg-white text-[#475569] hover:border-[#CBD5E1]'
                  }`}
                >
                  <Icon className="w-6 h-6" />
                  <span className="text-xs font-semibold text-center leading-tight">{opt.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Cash Calculator */}
        {paymentMethod === 'cash' && (
          <div className="bg-white border border-[#E2E8F0] rounded-2xl p-4 space-y-4">
            <p className="font-semibold text-[#0F172A] text-sm">เครื่องคำนวณเงินสด</p>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs text-[#475569] font-medium mb-1.5">รับเงินมา (บาท)</label>
                <input
                  id="cash-received-input"
                  type="number"
                  placeholder="0.00"
                  value={cashReceived}
                  onChange={(e) => setCashReceived(e.target.value)}
                  className="input-field text-lg font-bold text-center"
                />
              </div>
              <div>
                <label className="block text-xs text-[#475569] font-medium mb-1.5">เงินทอน (บาท)</label>
                <div className="input-field flex items-center justify-center text-lg font-extrabold text-[#10B981] bg-[#ECFDF5] border-[#6EE7B7]">
                  ฿{changeDue.toFixed(2)}
                </div>
              </div>
            </div>

            {/* Quick cash buttons */}
            <div className="flex flex-wrap gap-2">
              {[50, 100, 500, 1000].map(val => (
                <button
                  key={val}
                  onClick={() => setCashReceived(String(val))}
                  className="px-3.5 py-2 bg-[#F8FAFC] border border-[#E2E8F0] text-[#475569] rounded-xl text-sm font-semibold hover:border-[#CBD5E1] transition-colors"
                >
                  ฿{val}
                </button>
              ))}
              {order && (
                <button
                  onClick={() => setCashReceived(String(order.total_amount))}
                  className="px-3.5 py-2 bg-[#FFF7ED] border border-[#FED7AA] text-[#F97316] rounded-xl text-sm font-semibold hover:bg-[#FFEDD5] transition-colors"
                >
                  จ่ายพอดี ฿{order.total_amount.toFixed(0)}
                </button>
              )}
            </div>
          </div>
        )}

        {/* PromptPay QR */}
        {paymentMethod === 'promptpay' && order && (
          <div className="bg-white border border-[#E2E8F0] rounded-2xl p-6 flex flex-col items-center">
            <p className="text-xs font-bold text-[#94A3B8] uppercase tracking-widest mb-4">PromptPay QR Code</p>
            <div className="w-48 h-48 bg-white border-2 border-[#E2E8F0] rounded-2xl p-3 shadow-inner">
              <img
                src={`https://api.qrserver.com/v1/create-qr-code/?size=180x180&data=PROMPTPAY:12345:AMOUNT:${order.total_amount}`}
                alt="QR Code"
                className="w-full h-full object-contain"
              />
            </div>
            <div className="mt-4 text-center">
              <p className="text-2xl font-extrabold text-[#0F172A]">฿{order.total_amount.toFixed(2)}</p>
              <p className="text-xs text-[#94A3B8] mt-1">สแกนเพื่อชำระเงิน</p>
            </div>
          </div>
        )}

        {/* Credit Card */}
        {paymentMethod === 'credit_card' && order && (
          <div className="bg-white border border-[#E2E8F0] rounded-2xl p-8 flex flex-col items-center text-center">
            <div className="w-14 h-14 bg-[#EFF6FF] rounded-2xl flex items-center justify-center mb-4">
              <CreditCard className="w-7 h-7 text-[#3B82F6]" />
            </div>
            <p className="font-semibold text-[#0F172A] mb-1">รูดหรือแตะบัตรที่เครื่อง EDC</p>
            <p className="text-2xl font-extrabold text-[#F97316]">฿{order.total_amount.toFixed(2)}</p>
            <p className="text-xs text-[#94A3B8] mt-2">รอการยืนยันจากเครื่องรูดบัตร</p>
          </div>
        )}

        {/* Confirm Button */}
        <button
          id="btn-confirm-payment"
          onClick={handleProcessPayment}
          disabled={submitting || !order}
          className="btn btn-primary w-full text-base"
          style={{ minHeight: '56px' }}
        >
          {submitting ? (
            <Loader2 className="w-5 h-5 animate-spin" />
          ) : (
            'ยืนยันรับชำระเงิน'
          )}
        </button>

      </div>
    </div>
  );
}

export default function CheckoutPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen bg-[#F8FAFC] flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-[#F97316]" />
      </div>
    }>
      <CheckoutContent />
    </Suspense>
  );
}
