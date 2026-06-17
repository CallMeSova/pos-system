# แผนการพัฒนาระบบ POS สำหรับร้านอาหารแบบครบวงจร (Full POS System Plan)

แผนการพัฒนาระบบนี้ออกแบบมาสำหรับพัฒนาเว็บแอปพลิเคชันด้วย **Next.js (App Router)** ที่โฟลเดอร์ `d:\Next\pos-system` โดยจะเชื่อมต่อกับระบบ Backend REST API และฐานข้อมูล Supabase ที่อยู่ใน `d:\API\restaurant-api`

---

## 1. สถาปัตยกรรมระบบ (System Architecture)

```mermaid
graph TD
    Client[Next.js POS Frontend App] -->|HTTPS / REST API| Backend[Express.js API Server]
    Client -->|WebSockets / Realtime updates| SupabaseRealtime[Supabase Realtime Engine]
    Backend -->|Database Queries / RLS| SupabaseDB[Supabase PostgreSQL Database]
    Backend -->|Object Storage| SupabaseStorage[Supabase Storage bucket: menu-images]
```

* **Frontend Framework**: Next.js 14+ (App Router, React Server Components)
* **Styling**: Tailwind CSS + shadcn/ui (Radix UI) สำหรับ UI Component
* **State Management**: Zustand (น้ำหนักเบา, เหมาะสำหรับระบบตะกร้าและจัดการสถานะโต๊ะ)
* **API Integration**: Axios หรือ Native Fetch
* **Realtime Sync**: Supabase Realtime (สำหรับอัปเดตสถานะออเดอร์ในครัวแบบเรียลไทม์)

---

## 2. ข้อมูลฐานข้อมูลที่เชื่อมโยง (Database Schema Reference)
ระบบ POS จะทำงานร่วมกับตารางในฐานข้อมูลหลักดังนี้:
1. `users`: ผู้ใช้งานระบบและบทบาทหน้าที่ (`admin`, `manager`, `chef`, `waiter`, `customer`)
2. `tables`: จัดการสถานะโต๊ะ (`available`, `occupied`, `reserved`)
3. `categories`: หมวดหมู่เมนูอาหาร
4. `menu_items`: รายการอาหาร ราคา และรูปภาพ
5. `reservations`: การจองโต๊ะล่วงหน้า
6. `orders`: ออเดอร์หลักและสถานะ (`pending`, `cooking`, `served`, `completed`, `cancelled`)
7. `order_items`: รายละเอียดอาหารในแต่ละออเดอร์และคำสั่งพิเศษ (`special_instructions`)
8. `payments`: การชำระเงินและช่องทาง (`cash`, `credit_card`, `promptpay`)

---

## 3. โครงสร้างโมดูลและฟีเจอร์หลัก (Key Modules & Features)

### โมดูล 1: ระบบยืนยันตัวตนและจัดการสิทธิ์ (Authentication & RBAC)
* **ระบบ Login**: ตรวจสอบบัญชีผู้ใช้งานผ่าน REST API (`POST /api/auth/login`)
* **การจำกัดสิทธิ์ใช้งาน (Role-Based Access)**:
  * **Admin / Manager**: เข้าถึงหลังบ้าน, รายงานยอดขาย, จัดการเมนู และจัดการผู้ใช้งานได้ทั้งหมด
  * **Cashier**: หน้าขายหน้าร้าน (POS), เช็คบิล, ชำระเงิน และเปิด/ปิดโต๊ะ
  * **Waiter**: รับออเดอร์ที่โต๊ะผ่าน Tablet/Mobile, ตรวจสอบสถานะอาหาร
  * **Chef (Kitchen)**: ดูเฉพาะรายการอาหารที่ต้องทำในครัว (KDS) และเปลี่ยนสถานะอาหาร

### โมดูล 2: หน้าหลักแคชเชียร์หน้าร้าน (Cashier POS Interface)
หน้าจอหลักสำหรับอุปกรณ์ Tablet หรือ Desktop ของแคชเชียร์/พนักงานขาย:
* **Table Grid View**: แสดงผังโต๊ะอาหารจำลองและสถานะของแต่ละโต๊ะแบบเรียลไทม์ (สีเขียว = ว่าง, สีแดง = กำลังทาน/มีออเดอร์, สีเหลือง = จอง)
* **Menu Catalog & Search**:
  * ตัวกรองตามหมวดหมู่ (Categories) แบบ Tab-menu
  * แถบค้นหาชื่อเมนูด้วยคีย์เวิร์ด
  * ป้ายแสดงเมนูที่ "หมด" (is_available = false)
* **Cart Management**:
  * เลือกรายการอาหารลงตะกร้าของโต๊ะนั้นๆ
  * ปรับเพิ่ม/ลดจำนวน หรือลบรายการอาหาร
  * ใส่ข้อความพิเศษ (เช่น เผ็ดน้อย, ไม่ใส่หอม)
* **Order Submission**: ส่งออเดอร์ไปยังห้องครัวเพื่ออัปเดตสถานะเข้าคิวปรุงอาหาร

### โมดูล 3: หน้าจอสั่งอาหารสำหรับพนักงานเสิร์ฟ (Waiter Mobile/Tablet App)
* ออกแบบมารองรับหน้าจอมือถือ (Responsive Mobile First Layout)
* พนักงานเสิร์ฟล็อกอินแล้วเลือกโต๊ะที่ต้องการรับออเดอร์
* ส่งออเดอร์และบันทึกข้อมูล `user_id` ของพนักงานเสิร์ฟผู้รับออเดอร์

### โมดูล 4: หน้าจอแสดงผลในห้องครัว (Kitchen Display System - KDS)
* แสดงผลรายการอาหารที่ต้องปรุงเรียงตามเวลาที่สั่ง (First-in, First-out)
* **ระบบ Realtime**: เมื่อมีออเดอร์ใหม่เข้ามา หน้าจอในครัวจะอัปเดตอัตโนมัติทันที
* พนักงานครัวสามารถคลิกเพื่อเปลี่ยนสถานะ:
  * **Pending** (รอคิว) → **Cooking** (กำลังทำ)
  * **Cooking** (กำลังทำ) → **Served** (ปรุงเสร็จพร้อมเสิร์ฟ)

### โมดูล 5: ระบบชำระเงินและปิดโต๊ะ (Billing & Checkout)
* **เช็คบิล (Bill Summary)**: สรุปยอดรวมค่าอาหารและเครื่องดื่ม แยกตามโต๊ะ
* **Payment Methods**:
  * **Cash**: บันทึกยอดเงินสดที่รับและคำนวณเงินทอน
  * **PromptPay**: เจนเนอเรท QR Code พร้อมระบุยอดเงิน (Integration dynamic QR)
  * **Credit Card**: บันทึกรายละเอียดการชำระเงิน
* **Receipt Generation**: สร้างสลิปใบเสร็จรับเงินสำหรับพิมพ์ออกเครื่องพิมพ์ใบเสร็จความร้อน (Thermal Printer Integration)

### โมดูล 6: ระบบรายงานและแดชบอร์ดผู้บริหาร (Dashboard & Reports)
* สรุปยอดขายรายวัน/รายเดือน
* จัดอันดับเมนูขายดีที่สุด (Best Sellers)
* รายงานช่วงเวลาที่มีลูกค้าใช้บริการหนาแน่น

---

## 4. โครงสร้างโฟลเดอร์ของ Next.js (Folder Structure)

```text
d:\Next\pos-system\
├── src\
│   ├── app\
│   │   ├── (auth)\
│   │   │   └── login\page.tsx         # หน้า Login
│   │   ├── (dashboard)\
│   │   │   ├── layout.tsx             # Layout หลักของ Admin
│   │   │   ├── page.tsx               # แดชบอร์ดหลัก
│   │   │   ├── menu-items\page.tsx    # จัดการรายการอาหาร
│   │   │   └── users\page.tsx         # จัดการพนักงาน
│   │   ├── pos\
│   │   │   ├── page.tsx               # หน้าแคชเชียร์หลัก (ผังโต๊ะ / ตะกร้าสินค้า)
│   │   │   └── checkout\page.tsx      # หน้าชำระเงิน
│   │   ├── kitchen\
│   │   │   └── page.tsx               # หน้าจอในครัว (KDS)
│   │   ├── waiter\
│   │   │   └── page.tsx               # หน้าจอรับออเดอร์สำหรับพนักงานเสิร์ฟ
│   │   ├── layout.tsx
│   │   └── globals.css
│   ├── components\
│   │   ├── ui\                        # shadcn/ui components
│   │   ├── sidebar.tsx                # แถบเมนูด้านข้าง
│   │   ├── table-grid.tsx             # ผังโต๊ะอาหาร
│   │   ├── pos-cart.tsx               # ตะกร้าออเดอร์ POS
│   │   └── kds-card.tsx               # การ์ดแสดงรายการออเดอร์ในครัว
│   ├── hooks\
│   │   └── use-auth.ts                # Hook จัดการสถานะการเข้าสู่ระบบ
│   ├── services\
│   │   ├── api.ts                     # ตั้งค่า Axios/Fetch client
│   │   ├── auth.service.ts
│   │   ├── order.service.ts
│   │   └── table.service.ts
│   └── store\
│       └── use-cart-store.ts          # Zustand store จัดการตะกร้าสินค้า
├── package.json
└── tailwind.config.js
```

---

## 5. แผนการพัฒนาและแบ่งเฟสงาน (Development Roadmap)

```mermaid
gantt
    title Restaurant POS Development Roadmap
    dateFormat  YYYY-MM-DD
    section Phase 1: Setup & Auth
    Project Init & Boilerplate    :a1, 2026-06-18, 3d
    Authentication & RBAC         :a2, after a1, 3d
    section Phase 2: POS Front
    Table Layout Grid             :b1, after a2, 3d
    Menu Catalog & Cart Store     :b2, after b1, 4d
    section Phase 3: Kitchen & Waiter
    Waiter Mobile Order Screen    :c1, after b2, 3d
    KDS Realtime Screen           :c2, after c1, 4d
    section Phase 4: Billing
    Bill Summary & Payments       :d1, after c2, 4d
    Thermal Print Utility         :d2, after d1, 2d
    section Phase 5: Reports & Polish
    Analytics Dashboard           :e1, after d2, 3d
    UAT & System Testing          :e2, after e1, 3d
```

---

## 6. แนวทางด้าน UI/UX (UX/UI Design Guidelines)
* **Dark Mode Optimization**: ห้องครัวมักมีความร้อนและแสงน้อย ควรใช้ Dark Mode ในหน้าจอครัว (KDS) เพื่อให้อ่านง่ายและไม่แสบตา
* **Touch-Friendly Controls**: ปุ่มกดต่าง ๆ ในหน้า POS และ Waiter ต้องมีขนาดใหญ่เพียงพอสำหรับการสัมผัส (อย่างน้อย 48px x 48px)
* **Fast Checkout Flow**: ขั้นตอนการชำระเงินของแคชเชียร์ควรใช้จำนวนคลิกน้อยที่สุด และรองรับปุ่มลัด (Keyboard Shortcuts) เพื่อให้เช็คบิลได้รวดเร็วในชั่วโมงเร่งด่วน
* **Visual Status Identifiers**: ใช้สีที่สื่อความหมายชัดเจนสำหรับสถานะโต๊ะและสถานะออเดอร์ (เช่น สีส้ม = กำลังทำครัว, สีเขียวเสิร์ฟแล้ว, สีแดง = ยกเลิก)
