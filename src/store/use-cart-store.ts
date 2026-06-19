import { create } from 'zustand';
import { MenuItem } from '../services/menu.service';

export interface CartItem {
  menuItem: MenuItem;
  quantity: number;
  specialInstructions: string;
}

interface CartState {
  tableId: number | null;
  items: CartItem[];
  setTable: (tableId: number | null) => void;
  addItem: (menuItem: MenuItem, quantity?: number, specialInstructions?: string) => void;
  removeItem: (menuItemId: number) => void;
  updateQuantity: (menuItemId: number, quantity: number) => void;
  updateInstructions: (menuItemId: number, instructions: string) => void;
  clearCart: () => void;
  getCartTotal: () => number;
}

export const useCartStore = create<CartState>((set, get) => ({
  tableId: null,
  items: [],

  setTable: (tableId) => set({ tableId }),

  addItem: (menuItem, quantity = 1, specialInstructions = '') => {
    const items = get().items;
    const existingIndex = items.findIndex((item) => item.menuItem.id === menuItem.id);

    if (existingIndex > -1) {
      const updatedItems = [...items];
      updatedItems[existingIndex].quantity += quantity;
      if (specialInstructions) {
        const currentInstr = updatedItems[existingIndex].specialInstructions;
        updatedItems[existingIndex].specialInstructions = currentInstr 
          ? `${currentInstr}, ${specialInstructions}` 
          : specialInstructions;
      }
      set({ items: updatedItems });
    } else {
      set({ items: [...items, { menuItem, quantity, specialInstructions }] });
    }
  },

  removeItem: (menuItemId) => {
    set({ items: get().items.filter((item) => item.menuItem.id !== menuItemId) });
  },

  updateQuantity: (menuItemId, quantity) => {
    if (quantity <= 0) {
      get().removeItem(menuItemId);
      return;
    }
    const updatedItems = get().items.map((item) =>
      item.menuItem.id === menuItemId ? { ...item, quantity } : item
    );
    set({ items: updatedItems });
  },

  updateInstructions: (menuItemId, instructions) => {
    const updatedItems = get().items.map((item) =>
      item.menuItem.id === menuItemId ? { ...item, specialInstructions: instructions } : item
    );
    set({ items: updatedItems });
  },

  clearCart: () => set({ items: [] }),

  getCartTotal: () => {
    return get().items.reduce((total, item) => total + item.menuItem.price * item.quantity, 0);
  },
}));
