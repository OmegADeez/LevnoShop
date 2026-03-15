export interface Product {
  id: number;
  name: string;
  description: string | null;
  category: string | null;
  quantity: number;
  shelf_location: string | null;
  image_url: string;
  embedding_status: 'pending' | 'ready' | 'failed';
  created_at: string;
  updated_at: string;
}

export interface PaginatedProductList {
  products: Product[];
  total: number;
  page: number;
  limit: number;
}

export interface MatchCandidate {
  product: Product;
  similarity_score: number;
  rank: number;
}

export interface MatchResult {
  query_image_id: string;
  candidates: MatchCandidate[];
  match_time_ms: number;
  total_products_searched: number;
}

// Navigation param types
export type RootStackParamList = {
  Home: undefined;
  Camera: undefined;
  MatchResults: { results: MatchResult };
  InventoryList: undefined;
  AddProduct: undefined;
  ProductDetail: { product: Product };
};
