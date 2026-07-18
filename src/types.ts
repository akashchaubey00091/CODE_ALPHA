export interface User {
  id: string;
  email: string;
  username: string;
  role: 'user' | 'admin';
  createdAt: string;
}

export interface Review {
  id: string;
  name: string;
  rating: number;
  comment: string;
  createdAt: string;
}

export interface Product {
  id: string;
  name: string;
  description: string;
  price: number;
  image: string;
  category: string;
  rating: number;
  numReviews: number;
  countInStock: number;
  reviews: Review[];
  featured?: boolean;
}

export interface OrderItem {
  id: string;
  name: string;
  quantity: number;
  price: number;
  image: string;
}

export interface Order {
  id: string;
  userId: string;
  username: string;
  orderItems: OrderItem[];
  shippingAddress: string;
  paymentMethod: string;
  itemsPrice: number;
  shippingPrice: number;
  taxPrice: number;
  totalPrice: number;
  isPaid: boolean;
  paidAt?: string;
  isDelivered: boolean;
  deliveredAt?: string;
  status: 'Pending' | 'Processing' | 'Shipped' | 'Delivered';
  createdAt: string;
}

export interface AnalyticsSummary {
  totalSales: number;
  totalOrders: number;
  totalProducts: number;
  totalUsers: number;
  salesData: { name: string; sales: number; revenue: number }[];
  categorySales: { name: string; value: number }[];
  stockLevels: { name: string; stock: number }[];
  statusDistribution: { name: string; value: number }[];
  recentActivities: { id: string; type: 'order' | 'user' | 'stock'; message: string; time: string }[];
}
