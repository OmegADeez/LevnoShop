import axios from 'axios';
import { API_BASE_URL } from '../constants/config';
import { Product, PaginatedProductList, MatchResult } from '../types';

const api = axios.create({
  baseURL: `${API_BASE_URL}/api/v1`,
  timeout: 30000,
});

// Product API
export const productApi = {
  list: async (page = 1, limit = 20): Promise<PaginatedProductList> => {
    const response = await api.get('/products', { params: { page, limit } });
    return response.data;
  },

  get: async (id: number): Promise<Product> => {
    const response = await api.get(`/products/${id}`);
    return response.data;
  },

  create: async (formData: FormData): Promise<Product> => {
    const response = await api.post('/products', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return response.data;
  },

  update: async (id: number, formData: FormData): Promise<Product> => {
    const response = await api.put(`/products/${id}`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return response.data;
  },

  delete: async (id: number): Promise<void> => {
    await api.delete(`/products/${id}`);
  },

  updateStock: async (id: number, quantity: number): Promise<Product> => {
    const response = await api.patch(`/products/${id}/stock`, { quantity });
    return response.data;
  },
};

// Match API
export const matchApi = {
  match: async (
    formData: FormData,
    topK = 5,
    threshold = 0.3
  ): Promise<MatchResult> => {
    const response = await api.post('/match', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
      params: { top_k: topK, threshold },
    });
    return response.data;
  },
};

// Helper to get full image URL
export const getImageUrl = (imagePath: string): string => {
  if (imagePath.startsWith('http')) return imagePath;
  return `${API_BASE_URL}${imagePath}`;
};

export default api;
