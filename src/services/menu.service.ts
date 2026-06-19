import { api } from './api';

export interface Category {
  id: number;
  name: string;
}

export interface MenuItem {
  id: number;
  category_id: number;
  name: string;
  description: string;
  price: number;
  is_available: boolean;
  image_url?: string;
  categories?: {
    id: number;
    name: string;
  };
}

export const menuService = {
  getCategories: async (): Promise<Category[]> => {
    const response = await api.get('/api/categories');
    return response.data.data || [];
  },

  getMenuItems: async (categoryId?: number, available?: boolean): Promise<MenuItem[]> => {
    const params: any = {};
    if (categoryId) params.category_id = categoryId;
    if (available !== undefined) params.available = available.toString();
    
    const response = await api.get('/api/menu-items', { params });
    return response.data.data || [];
  },

  getMenuItemById: async (id: number): Promise<MenuItem> => {
    const response = await api.get(`/api/menu-items/${id}`);
    return response.data.data;
  }
};
