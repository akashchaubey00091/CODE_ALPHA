import express from "express";
import path from "path";
import fs from "fs";
import { createServer as createViteServer } from "vite";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = 3000;

app.use(express.json());

// Path to JSON DB file for persistence
const DB_PATH = path.join(process.cwd(), "db.json");

// Types for DB
interface UserRecord {
  id: string;
  email: string;
  username: string;
  passwordHash: string; // Plain-text for simpler mock auth in development
  role: "user" | "admin";
  createdAt: string;
}

interface ReviewRecord {
  id: string;
  name: string;
  rating: number;
  comment: string;
  createdAt: string;
}

interface ProductRecord {
  id: string;
  name: string;
  description: string;
  price: number;
  image: string;
  category: string;
  rating: number;
  numReviews: number;
  countInStock: number;
  reviews: ReviewRecord[];
  featured?: boolean;
}

interface OrderItemRecord {
  id: string;
  name: string;
  quantity: number;
  price: number;
  image: string;
}

interface OrderRecord {
  id: string;
  userId: string;
  username: string;
  orderItems: OrderItemRecord[];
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
  status: "Pending" | "Processing" | "Shipped" | "Delivered";
  createdAt: string;
}

interface ActivityRecord {
  id: string;
  type: "order" | "user" | "stock";
  message: string;
  time: string;
}

interface DbSchema {
  users: UserRecord[];
  products: ProductRecord[];
  orders: OrderRecord[];
  activities: ActivityRecord[];
}

// Initial/Seed Data
const DEFAULT_PRODUCTS: ProductRecord[] = [
  {
    id: "prod-1",
    name: "Apex Performance Running Shoes",
    description: "Engineered with high-rebound cushioning and a breathable mesh upper, the Apex Runner is designed for ultimate distance comfort and speed. Featuring a durable carbon-rubber outsole for high traction.",
    price: 129.99,
    image: "https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=600&auto=format&fit=crop&q=80",
    category: "Footwear",
    rating: 4.8,
    numReviews: 3,
    countInStock: 15,
    featured: true,
    reviews: [
      { id: "rev-1", name: "John Doe", rating: 5, comment: "Most comfortable runners I've ever owned. Lightweight and super responsive!", createdAt: "2026-07-10T14:30:00Z" },
      { id: "rev-2", name: "Sarah Connor", rating: 4.5, comment: "Great fit and supportive. Perfect for long training sessions.", createdAt: "2026-07-12T09:15:00Z" },
      { id: "rev-3", name: "Miles Dyson", rating: 5, comment: "Futuristic comfort. Fits like a glove.", createdAt: "2026-07-15T18:22:00Z" }
    ]
  },
  {
    id: "prod-2",
    name: "Elite Chronograph Sport Watch",
    description: "A precision timekeeper meeting luxury aesthetics. Features sub-dials for seconds, minutes, and hours, dynamic tachymeter bezel, premium water-resistant stainless steel casing, and a genuine leather strap.",
    price: 249.99,
    image: "https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=600&auto=format&fit=crop&q=80",
    category: "Accessories",
    rating: 4.6,
    numReviews: 2,
    countInStock: 8,
    featured: true,
    reviews: [
      { id: "rev-4", name: "Tony Stark", rating: 5, comment: "Elegant, sturdy, and extremely precise. Excellent craftsmanship.", createdAt: "2026-07-05T11:00:00Z" },
      { id: "rev-5", name: "Bruce Wayne", rating: 4, comment: "A solid watch for formal events. Subdued but premium.", createdAt: "2026-07-08T22:11:00Z" }
    ]
  },
  {
    id: "prod-3",
    name: "SoundPro ANC Wireless Headphones",
    description: "Immerse yourself in high-fidelity sound. Advanced Hybrid Active Noise Cancellation (ANC) blocks out 95% of background noise. Features 40-hour battery life, luxury memory-foam ear cushions, and spatial audio drivers.",
    price: 189.99,
    image: "https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=600&auto=format&fit=crop&q=80",
    category: "Electronics",
    rating: 4.9,
    numReviews: 3,
    countInStock: 25,
    featured: true,
    reviews: [
      { id: "rev-6", name: "Clark Kent", rating: 5, comment: "I can block out all the noise of the city. Absolute perfection.", createdAt: "2026-07-13T08:05:00Z" },
      { id: "rev-7", name: "Diana Prince", rating: 5, comment: "Stunning frequency response. Crystal clear acoustic clarity.", createdAt: "2026-07-14T12:30:00Z" },
      { id: "rev-8", name: "Peter Parker", rating: 4.8, comment: "Awesome bass and comfort. Highly recommend!", createdAt: "2026-07-16T15:45:00Z" }
    ]
  },
  {
    id: "prod-4",
    name: "Activewear Performance Hoodie",
    description: "Stay warm while staying active. Engineered with four-way stretch athletic fabric, sweat-wicking moisture management, and tailored fit. Perfect for high-intensity training or casual lounge-wear.",
    price: 59.99,
    image: "https://images.unsplash.com/photo-1556821840-3a63f95609a7?w=600&auto=format&fit=crop&q=80",
    category: "Apparel",
    rating: 4.4,
    numReviews: 2,
    countInStock: 4, // Low stock on purpose for dashboard alerts!
    reviews: [
      { id: "rev-9", name: "Barry Allen", rating: 5, comment: "Stretchy enough for rapid acceleration. Very breathable.", createdAt: "2026-07-14T19:20:00Z" },
      { id: "rev-10", name: "Wally West", rating: 3.8, comment: "Good hoodie, but fits slightly tight around the shoulders.", createdAt: "2026-07-15T10:10:00Z" }
    ]
  },
  {
    id: "prod-5",
    name: "Ergonomic Mechanical Keyboard",
    description: "Designed for heavy typists and gamers alike. Features tactile hot-swappable mechanical switches, premium PBT keycaps, an integrated magnetic wrist rest, and fully customizable per-key dynamic RGB backlighting.",
    price: 149.99,
    image: "https://images.unsplash.com/photo-1587829741301-dc798b83add3?w=600&auto=format&fit=crop&q=80",
    category: "Electronics",
    rating: 4.7,
    numReviews: 2,
    countInStock: 12,
    reviews: [
      { id: "rev-11", name: "Linus T.", rating: 5, comment: "Excellent clicky feedback and build quality. No flex whatsoever.", createdAt: "2026-07-11T16:00:00Z" },
      { id: "rev-12", name: "Ada Lovelace", rating: 4.5, comment: "Extremely pleasing key travel and layout structure.", createdAt: "2026-07-13T14:40:00Z" }
    ]
  },
  {
    id: "prod-6",
    name: "Smart Health Fitness Tracker",
    description: "Keep tabs on your well-being. Built-in photoplethysmogram heart rate sensor, skin temperature tracking, sleep cycle analyzer, and integrated GPS tracker. Synced notifications with standard smartphones.",
    price: 79.99,
    image: "https://images.unsplash.com/photo-1575311373937-040b8e1fd5b6?w=600&auto=format&fit=crop&q=80",
    category: "Electronics",
    rating: 4.2,
    numReviews: 2,
    countInStock: 2, // Low stock on purpose for alerts!
    reviews: [
      { id: "rev-13", name: "Hal Jordan", rating: 4.5, comment: "Accurate step counting. Battery easily lasts 7 days.", createdAt: "2026-07-09T08:33:00Z" },
      { id: "rev-14", name: "Carol Ferris", rating: 4, comment: "Functional, light weight, but the charger is proprietary.", createdAt: "2026-07-12T17:15:00Z" }
    ]
  },
  {
    id: "prod-7",
    name: "Minimalist Full-Grain Leather Wallet",
    description: "Handcrafted from top-tier full-grain hide, this slim wallet features RFID blocking protection, space for up to 8 credit cards, and a heavy-duty stainless steel integrated money clip.",
    price: 39.99,
    image: "https://images.unsplash.com/photo-1627124765135-56a647d78ce4?w=600&auto=format&fit=crop&q=80",
    category: "Accessories",
    rating: 4.5,
    numReviews: 2,
    countInStock: 30,
    reviews: [
      { id: "rev-15", name: "Arthur Dent", rating: 4, comment: "Nice leather smell. Fits perfectly in the front pocket.", createdAt: "2026-07-15T12:00:00Z" },
      { id: "rev-16", name: "Ford Prefect", rating: 5, comment: "Incredibly compact, yet holds all my intergalactic credentials.", createdAt: "2026-07-16T11:45:00Z" }
    ]
  },
  {
    id: "prod-8",
    name: "Durable Weatherproof Trail Backpack",
    description: "A rugged companion for wilderness exploration or urban commuting. Made from waterproof 1000D Cordura, features ergonomic weight-distributing padded shoulder straps, dual bottle pouches, and a padded 16-inch laptop pocket.",
    price: 89.99,
    image: "https://images.unsplash.com/photo-1553062407-98eeb64c6a62?w=600&auto=format&fit=crop&q=80",
    category: "Accessories",
    rating: 4.7,
    numReviews: 3,
    countInStock: 18,
    reviews: [
      { id: "rev-17", name: "Steve Rogers", rating: 5, comment: "Extremely tough. Survived several hazardous hiking trips perfectly.", createdAt: "2026-07-06T15:30:00Z" },
      { id: "rev-18", name: "Sam Wilson", rating: 4.8, comment: "Comfortable harness. Doesn't shift even during light running.", createdAt: "2026-07-09T09:20:00Z" },
      { id: "rev-19", name: "Bucky Barnes", rating: 4.2, comment: "Heavy-duty zippers are great. Excellent capacity.", createdAt: "2026-07-11T18:10:00Z" }
    ]
  }
];

const DEFAULT_USERS: UserRecord[] = [
  {
    id: "user-admin",
    email: "admin@store.com",
    username: "admin",
    passwordHash: "admin123", // Simplified plain-text for easy onboarding/evaluation
    role: "admin",
    createdAt: "2026-07-01T08:00:00Z"
  },
  {
    id: "user-demo",
    email: "demo@user.com",
    username: "demo",
    passwordHash: "demo123",
    role: "user",
    createdAt: "2026-07-02T10:00:00Z"
  },
  {
    id: "user-3",
    email: "john.doe@gmail.com",
    username: "John Doe",
    passwordHash: "john123",
    role: "user",
    createdAt: "2026-07-05T14:22:00Z"
  }
];

const DEFAULT_ORDERS: OrderRecord[] = [
  {
    id: "order-1001",
    userId: "user-3",
    username: "John Doe",
    orderItems: [
      { id: "prod-1", name: "Apex Performance Running Shoes", quantity: 1, price: 129.99, image: "https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=600&auto=format&fit=crop&q=80" },
      { id: "prod-7", name: "Minimalist Full-Grain Leather Wallet", quantity: 1, price: 39.99, image: "https://images.unsplash.com/photo-1627124765135-56a647d78ce4?w=600&auto=format&fit=crop&q=80" }
    ],
    shippingAddress: "221B Baker St, London, UK",
    paymentMethod: "Credit Card",
    itemsPrice: 169.98,
    shippingPrice: 10.00,
    taxPrice: 13.60,
    totalPrice: 193.58,
    isPaid: true,
    paidAt: "2026-07-14T14:32:00Z",
    isDelivered: true,
    deliveredAt: "2026-07-17T11:20:00Z",
    status: "Delivered",
    createdAt: "2026-07-14T14:30:00Z"
  },
  {
    id: "order-1002",
    userId: "user-demo",
    username: "demo",
    orderItems: [
      { id: "prod-3", name: "SoundPro ANC Wireless Headphones", quantity: 1, price: 189.99, image: "https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=600&auto=format&fit=crop&q=80" }
    ],
    shippingAddress: "1600 Amphitheatre Pkwy, Mountain View, CA",
    paymentMethod: "PayPal",
    itemsPrice: 189.99,
    shippingPrice: 0.00,
    taxPrice: 15.20,
    totalPrice: 205.19,
    isPaid: true,
    paidAt: "2026-07-16T16:00:00Z",
    isDelivered: false,
    status: "Processing",
    createdAt: "2026-07-16T15:45:00Z"
  },
  {
    id: "order-1003",
    userId: "user-3",
    username: "John Doe",
    orderItems: [
      { id: "prod-5", name: "Ergonomic Mechanical Keyboard", quantity: 1, price: 149.99, image: "https://images.unsplash.com/photo-1587829741301-dc798b83add3?w=600&auto=format&fit=crop&q=80" }
    ],
    shippingAddress: "221B Baker St, London, UK",
    paymentMethod: "Credit Card",
    itemsPrice: 149.99,
    shippingPrice: 10.00,
    taxPrice: 12.00,
    totalPrice: 171.99,
    isPaid: false,
    isDelivered: false,
    status: "Pending",
    createdAt: "2026-07-17T18:30:00Z"
  }
];

const DEFAULT_ACTIVITIES: ActivityRecord[] = [
  { id: "act-1", type: "user", message: "New user John Doe registered", time: "2026-07-05T14:22:00Z" },
  { id: "act-2", type: "order", message: "Order #1001 placed by John Doe ($193.58)", time: "2026-07-14T14:30:00Z" },
  { id: "act-3", type: "order", message: "Order #1002 placed by demo ($205.19)", time: "2026-07-16T15:45:00Z" },
  { id: "act-4", type: "order", message: "Order #1003 placed by John Doe ($171.99)", time: "2026-07-17T18:30:00Z" },
  { id: "act-5", type: "stock", message: "Product 'Activewear Performance Hoodie' is low on stock (4 remaining)", time: "2026-07-18T09:00:00Z" },
  { id: "act-6", type: "stock", message: "Product 'Smart Health Fitness Tracker' is low on stock (2 remaining)", time: "2026-07-18T10:15:00Z" }
];

// Read database from file, or seed default data
function readDb(): DbSchema {
  try {
    if (fs.existsSync(DB_PATH)) {
      const raw = fs.readFileSync(DB_PATH, "utf-8");
      return JSON.parse(raw);
    }
  } catch (error) {
    console.error("Error reading database file, using defaults:", error);
  }

  // Write default seed database
  const db: DbSchema = {
    users: DEFAULT_USERS,
    products: DEFAULT_PRODUCTS,
    orders: DEFAULT_ORDERS,
    activities: DEFAULT_ACTIVITIES,
  };
  writeDb(db);
  return db;
}

function writeDb(db: DbSchema) {
  try {
    fs.writeFileSync(DB_PATH, JSON.stringify(db, null, 2), "utf-8");
  } catch (error) {
    console.error("Error writing database file:", error);
  }
}

// Ensure database is initialized
let db = readDb();

// Helper to push activity logs
function logActivity(type: "order" | "user" | "stock", message: string) {
  const dbData = readDb();
  const newActivity: ActivityRecord = {
    id: `act-${Date.now()}`,
    type,
    message,
    time: new Date().toISOString()
  };
  dbData.activities.unshift(newActivity);
  // Keep only last 50 activities
  if (dbData.activities.length > 50) {
    dbData.activities = dbData.activities.slice(0, 50);
  }
  writeDb(dbData);
}

// ----------------------------------------------------
// AUTH ENDPOINTS
// ----------------------------------------------------

app.post("/api/auth/register", (req, res) => {
  const { email, username, password } = req.body;
  if (!email || !username || !password) {
    return res.status(400).json({ message: "All fields are required" });
  }

  const dbData = readDb();
  const existingUser = dbData.users.find(u => u.email.toLowerCase() === email.toLowerCase());
  if (existingUser) {
    return res.status(400).json({ message: "Email is already registered" });
  }

  const existingUsername = dbData.users.find(u => u.username.toLowerCase() === username.toLowerCase());
  if (existingUsername) {
    return res.status(400).json({ message: "Username is already taken" });
  }

  const newUser: UserRecord = {
    id: `user-${Date.now()}`,
    email,
    username,
    passwordHash: password, // plain text for simple development database
    role: "user",
    createdAt: new Date().toISOString()
  };

  dbData.users.push(newUser);
  writeDb(dbData);

  logActivity("user", `New user ${username} registered`);

  const { passwordHash, ...userResponse } = newUser;
  res.status(201).json({ ...userResponse, token: `token_${newUser.id}` });
});

app.post("/api/auth/login", (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) {
    return res.status(400).json({ message: "Email and password are required" });
  }

  const dbData = readDb();
  const user = dbData.users.find(
    u => u.email.toLowerCase() === email.toLowerCase() && u.passwordHash === password
  );

  if (!user) {
    return res.status(401).json({ message: "Invalid email or password" });
  }

  const { passwordHash, ...userResponse } = user;
  res.json({ ...userResponse, token: `token_${user.id}` });
});

app.get("/api/auth/me", (req, res) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return res.status(401).json({ message: "Unauthorized" });
  }

  const token = authHeader.split(" ")[1];
  const userId = token.replace("token_", "");

  const dbData = readDb();
  const user = dbData.users.find(u => u.id === userId);
  if (!user) {
    return res.status(401).json({ message: "Unauthorized user session" });
  }

  const { passwordHash, ...userResponse } = user;
  res.json(userResponse);
});


// ----------------------------------------------------
// PRODUCT ENDPOINTS
// ----------------------------------------------------

app.get("/api/products", (req, res) => {
  const dbData = readDb();
  const { category, search, sort } = req.query;
  
  let result = [...dbData.products];

  if (category && category !== "All") {
    result = result.filter(p => p.category.toLowerCase() === (category as string).toLowerCase());
  }

  if (search) {
    const q = (search as string).toLowerCase();
    result = result.filter(
      p => p.name.toLowerCase().includes(q) || p.description.toLowerCase().includes(q)
    );
  }

  if (sort) {
    if (sort === "price-low") {
      result.sort((a, b) => a.price - b.price);
    } else if (sort === "price-high") {
      result.sort((a, b) => b.price - a.price);
    } else if (sort === "rating") {
      result.sort((a, b) => b.rating - a.rating);
    }
  }

  res.json(result);
});

app.get("/api/products/:id", (req, res) => {
  const dbData = readDb();
  const product = dbData.products.find(p => p.id === req.params.id);
  if (!product) {
    return res.status(404).json({ message: "Product not found" });
  }
  res.json(product);
});

// Post review
app.post("/api/products/:id/reviews", (req, res) => {
  const { name, rating, comment } = req.body;
  if (!name || !rating || !comment) {
    return res.status(400).json({ message: "Name, rating, and comment are required" });
  }

  const dbData = readDb();
  const productIndex = dbData.products.findIndex(p => p.id === req.params.id);
  if (productIndex === -1) {
    return res.status(404).json({ message: "Product not found" });
  }

  const newReview: ReviewRecord = {
    id: `rev-${Date.now()}`,
    name,
    rating: Number(rating),
    comment,
    createdAt: new Date().toISOString()
  };

  const product = dbData.products[productIndex];
  product.reviews.push(newReview);
  product.numReviews = product.reviews.length;
  product.rating = Number(
    (product.reviews.reduce((sum, r) => sum + r.rating, 0) / product.reviews.length).toFixed(1)
  );

  writeDb(dbData);
  res.status(201).json(product);
});

// Admin Product Create
app.post("/api/products", (req, res) => {
  const { name, description, price, image, category, countInStock } = req.body;
  if (!name || !description || price === undefined || !image || !category || countInStock === undefined) {
    return res.status(400).json({ message: "All product fields are required" });
  }

  const dbData = readDb();
  const newProduct: ProductRecord = {
    id: `prod-${Date.now()}`,
    name,
    description,
    price: Number(price),
    image,
    category,
    countInStock: Number(countInStock),
    rating: 0,
    numReviews: 0,
    reviews: []
  };

  dbData.products.push(newProduct);
  writeDb(dbData);

  logActivity("stock", `Product created: ${name} (Stock: ${countInStock})`);

  res.status(201).json(newProduct);
});

// Admin Product Update
app.put("/api/products/:id", (req, res) => {
  const { name, description, price, image, category, countInStock } = req.body;
  
  const dbData = readDb();
  const productIndex = dbData.products.findIndex(p => p.id === req.params.id);
  if (productIndex === -1) {
    return res.status(404).json({ message: "Product not found" });
  }

  const existing = dbData.products[productIndex];
  
  const updatedProduct = {
    ...existing,
    name: name ?? existing.name,
    description: description ?? existing.description,
    price: price !== undefined ? Number(price) : existing.price,
    image: image ?? existing.image,
    category: category ?? existing.category,
    countInStock: countInStock !== undefined ? Number(countInStock) : existing.countInStock
  };

  dbData.products[productIndex] = updatedProduct;
  writeDb(dbData);

  logActivity("stock", `Product updated: ${updatedProduct.name}`);

  // Push alert if stock drops below threshold
  if (updatedProduct.countInStock <= 5 && existing.countInStock > 5) {
    logActivity("stock", `Alert: ${updatedProduct.name} is running low on stock (${updatedProduct.countInStock} remaining)`);
  }

  res.json(updatedProduct);
});

// Admin Product Delete
app.delete("/api/products/:id", (req, res) => {
  const dbData = readDb();
  const product = dbData.products.find(p => p.id === req.params.id);
  if (!product) {
    return res.status(404).json({ message: "Product not found" });
  }

  dbData.products = dbData.products.filter(p => p.id !== req.params.id);
  writeDb(dbData);

  logActivity("stock", `Product deleted: ${product.name}`);

  res.json({ message: "Product successfully deleted" });
});


// ----------------------------------------------------
// ORDER ENDPOINTS
// ----------------------------------------------------

app.get("/api/orders", (req, res) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return res.status(401).json({ message: "Unauthorized" });
  }

  const token = authHeader.split(" ")[1];
  const userId = token.replace("token_", "");

  const dbData = readDb();
  const user = dbData.users.find(u => u.id === userId);
  if (!user) {
    return res.status(401).json({ message: "Unauthorized user" });
  }

  if (user.role === "admin") {
    // Admins see all orders
    res.json(dbData.orders);
  } else {
    // Regular users see only their orders
    const userOrders = dbData.orders.filter(o => o.userId === userId);
    res.json(userOrders);
  }
});

app.post("/api/orders", (req, res) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return res.status(401).json({ message: "Unauthorized" });
  }

  const token = authHeader.split(" ")[1];
  const userId = token.replace("token_", "");

  const dbData = readDb();
  const user = dbData.users.find(u => u.id === userId);
  if (!user) {
    return res.status(401).json({ message: "Unauthorized user" });
  }

  const { orderItems, shippingAddress, paymentMethod, itemsPrice, shippingPrice, taxPrice, totalPrice } = req.body;

  if (!orderItems || orderItems.length === 0) {
    return res.status(400).json({ message: "No items in the order" });
  }

  // Deduct inventory stock
  for (const item of orderItems) {
    const product = dbData.products.find(p => p.id === item.id);
    if (!product) {
      return res.status(404).json({ message: `Product ${item.name} not found` });
    }
    if (product.countInStock < item.quantity) {
      return res.status(400).json({ message: `Product ${item.name} is out of stock` });
    }
    product.countInStock -= item.quantity;

    // Log if stock goes low
    if (product.countInStock <= 5) {
      logActivity("stock", `Product '${product.name}' is low on stock (${product.countInStock} remaining)`);
    }
  }

  const newOrder: OrderRecord = {
    id: `order-${1000 + dbData.orders.length + 1}`,
    userId,
    username: user.username,
    orderItems,
    shippingAddress,
    paymentMethod,
    itemsPrice: Number(itemsPrice),
    shippingPrice: Number(shippingPrice),
    taxPrice: Number(taxPrice),
    totalPrice: Number(totalPrice),
    isPaid: true, // simplified: assume successfully paid upon ordering
    paidAt: new Date().toISOString(),
    isDelivered: false,
    status: "Pending",
    createdAt: new Date().toISOString()
  };

  dbData.orders.unshift(newOrder); // Add to beginning
  writeDb(dbData);

  logActivity("order", `Order #${newOrder.id} placed by ${user.username} ($${newOrder.totalPrice.toFixed(2)})`);

  res.status(201).json(newOrder);
});

// Admin status change
app.put("/api/orders/:id/status", (req, res) => {
  const { status } = req.body;
  if (!status) {
    return res.status(400).json({ message: "Status is required" });
  }

  const dbData = readDb();
  const orderIndex = dbData.orders.findIndex(o => o.id === req.params.id);
  if (orderIndex === -1) {
    return res.status(404).json({ message: "Order not found" });
  }

  const order = dbData.orders[orderIndex];
  order.status = status;
  
  if (status === "Delivered") {
    order.isDelivered = true;
    order.deliveredAt = new Date().toISOString();
  }

  writeDb(dbData);

  logActivity("order", `Order #${order.id} status updated to: ${status}`);

  res.json(order);
});


// ----------------------------------------------------
// USER ENDPOINTS (ADMIN)
// ----------------------------------------------------

app.get("/api/users", (req, res) => {
  const dbData = readDb();
  const safeUsers = dbData.users.map(({ passwordHash, ...u }) => u);
  res.json(safeUsers);
});

app.post("/api/users", (req, res) => {
  const { email, username, password, role } = req.body;
  if (!email || !username || !password || !role) {
    return res.status(400).json({ message: "All fields are required" });
  }

  const dbData = readDb();
  const existingUser = dbData.users.find(u => u.email.toLowerCase() === email.toLowerCase());
  if (existingUser) {
    return res.status(400).json({ message: "Email already exists" });
  }

  const newUser: UserRecord = {
    id: `user-${Date.now()}`,
    email,
    username,
    passwordHash: password,
    role,
    createdAt: new Date().toISOString()
  };

  dbData.users.push(newUser);
  writeDb(dbData);

  logActivity("user", `User '${username}' created manually with role '${role}'`);

  const { passwordHash, ...userResponse } = newUser;
  res.status(201).json(userResponse);
});

app.put("/api/users/:id/role", (req, res) => {
  const { role } = req.body;
  if (!role || (role !== "user" && role !== "admin")) {
    return res.status(400).json({ message: "Valid role is required (user/admin)" });
  }

  const dbData = readDb();
  const user = dbData.users.find(u => u.id === req.params.id);
  if (!user) {
    return res.status(404).json({ message: "User not found" });
  }

  user.role = role;
  writeDb(dbData);

  logActivity("user", `User '${user.username}' role updated to '${role}'`);

  const { passwordHash, ...userResponse } = user;
  res.json(userResponse);
});

app.delete("/api/users/:id", (req, res) => {
  const dbData = readDb();
  const user = dbData.users.find(u => u.id === req.params.id);
  if (!user) {
    return res.status(404).json({ message: "User not found" });
  }

  if (user.role === "admin" && dbData.users.filter(u => u.role === "admin").length <= 1) {
    return res.status(400).json({ message: "Cannot delete the last admin user" });
  }

  dbData.users = dbData.users.filter(u => u.id !== req.params.id);
  writeDb(dbData);

  logActivity("user", `User '${user.username}' deleted`);

  res.json({ message: "User successfully deleted" });
});


// ----------------------------------------------------
// ANALYTICS & SIMULATION ENDPOINTS
// ----------------------------------------------------

app.get("/api/analytics", (req, res) => {
  const dbData = readDb();
  
  // Total stats
  const paidOrders = dbData.orders.filter(o => o.isPaid);
  const totalSales = paidOrders.reduce((sum, o) => sum + o.totalPrice, 0);
  const totalOrders = dbData.orders.length;
  const totalProducts = dbData.products.length;
  const totalUsers = dbData.users.length;

  // Sales over time (group by Date)
  // Let's take the last 7 days or format from the existing orders
  const salesMap: Record<string, { sales: number; revenue: number }> = {};
  
  // Populate last 7 days with 0s
  for (let i = 6; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    const dateStr = d.toISOString().slice(5, 10); // MM-DD
    salesMap[dateStr] = { sales: 0, revenue: 0 };
  }

  // Aggregate order sales
  dbData.orders.forEach(order => {
    const dateStr = order.createdAt.slice(5, 10); // MM-DD
    if (salesMap[dateStr] !== undefined) {
      salesMap[dateStr].sales += 1;
      salesMap[dateStr].revenue += order.totalPrice;
    } else {
      // If order is slightly older, we can still list it or ignore for last 7 days
      salesMap[dateStr] = { sales: 1, revenue: order.totalPrice };
    }
  });

  const salesData = Object.keys(salesMap).map(key => ({
    name: key,
    sales: salesMap[key].sales,
    revenue: Number(salesMap[key].revenue.toFixed(2))
  })).sort((a, b) => a.name.localeCompare(b.name));

  // Category sales distribution
  const categoryMap: Record<string, number> = {};
  dbData.orders.forEach(order => {
    order.orderItems.forEach(item => {
      // Find item's category from product database
      const product = dbData.products.find(p => p.id === item.id);
      const cat = product ? product.category : "Other";
      categoryMap[cat] = (categoryMap[cat] || 0) + item.price * item.quantity;
    });
  });

  const categorySales = Object.keys(categoryMap).map(key => ({
    name: key,
    value: Number(categoryMap[key].toFixed(2))
  }));

  // If empty, put mock defaults so charts render beautifully
  if (categorySales.length === 0) {
    categorySales.push(
      { name: "Electronics", value: 339.98 },
      { name: "Footwear", value: 129.99 },
      { name: "Accessories", value: 39.99 }
    );
  }

  // Stock levels
  const stockLevels = dbData.products.map(p => ({
    name: p.name.length > 20 ? p.name.slice(0, 18) + "..." : p.name,
    stock: p.countInStock
  }));

  // Order status distribution
  const statusMap: Record<string, number> = { Pending: 0, Processing: 0, Shipped: 0, Delivered: 0 };
  dbData.orders.forEach(o => {
    statusMap[o.status] = (statusMap[o.status] || 0) + 1;
  });
  const statusDistribution = Object.keys(statusMap).map(key => ({
    name: key,
    value: statusMap[key]
  }));

  res.json({
    totalSales: Number(totalSales.toFixed(2)),
    totalOrders,
    totalProducts,
    totalUsers,
    salesData,
    categorySales,
    stockLevels,
    statusDistribution,
    recentActivities: dbData.activities.slice(0, 10)
  });
});

// Endpoint to simulate a real-time sale
app.post("/api/analytics/simulate-sale", (req, res) => {
  const dbData = readDb();
  
  if (dbData.products.length === 0) {
    return res.status(400).json({ message: "No products available to simulate" });
  }

  const buyers = [
    "Bruce Banner", "Selina Kyle", "Clark Kent", "Peter Parker", "Barry Allen", 
    "Tony Stark", "Steve Rogers", "Wanda Maximoff", "Natasha Romanoff", "Arthur Curry"
  ];
  const addresses = [
    "742 Evergreen Terrace, Springfield", "124 Conch St, Bikini Bottom", "308 Negra Arroyo Lane, Albuquerque",
    "Bag End, Underhill, Shire", "Xavier Academy, Westchester, NY", "Wayne Manor, Gotham City"
  ];
  const paymentMethods = ["Credit Card", "PayPal", "Apple Pay", "Google Pay"];

  // Select random buyer, address, payment, product
  const buyer = buyers[Math.floor(Math.random() * buyers.length)];
  const address = addresses[Math.floor(Math.random() * addresses.length)];
  const payment = paymentMethods[Math.floor(Math.random() * paymentMethods.length)];
  
  const product = dbData.products[Math.floor(Math.random() * dbData.products.length)];
  const quantity = Math.floor(Math.random() * 2) + 1; // 1 or 2

  // Deduct stock if available (or refill automatically to keep simulation going!)
  if (product.countInStock < quantity) {
    product.countInStock += 20; // Refill automatically for mock simulation
    logActivity("stock", `Restocked ${product.name} with 20 items (simulation automatic refill)`);
  }
  product.countInStock -= quantity;

  const itemsPrice = product.price * quantity;
  const shippingPrice = itemsPrice > 100 ? 0 : 9.99;
  const taxPrice = Number((itemsPrice * 0.08).toFixed(2));
  const totalPrice = Number((itemsPrice + shippingPrice + taxPrice).toFixed(2));

  const newOrder: OrderRecord = {
    id: `order-${1000 + dbData.orders.length + 1}`,
    userId: `user-simulated`,
    username: buyer,
    orderItems: [
      { id: product.id, name: product.name, quantity, price: product.price, image: product.image }
    ],
    shippingAddress: address,
    paymentMethod: payment,
    itemsPrice: Number(itemsPrice.toFixed(2)),
    shippingPrice,
    taxPrice,
    totalPrice,
    isPaid: true,
    paidAt: new Date().toISOString(),
    isDelivered: false,
    status: Math.random() > 0.5 ? "Processing" : "Pending",
    createdAt: new Date().toISOString()
  };

  dbData.orders.unshift(newOrder);
  writeDb(dbData);

  logActivity("order", `Simulated Order #${newOrder.id} placed by ${buyer} ($${totalPrice.toFixed(2)})`);

  if (product.countInStock <= 5) {
    logActivity("stock", `Product '${product.name}' is low on stock (${product.countInStock} remaining)`);
  }

  res.status(201).json(newOrder);
});


// ----------------------------------------------------
// VITE DEV SERVER OR STATIC PRODUCTION BUILD MIDDLEWARE
// ----------------------------------------------------

async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    // Mount Vite dev server in development
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
    console.log("Vite development server mounted");
  } else {
    // Serve static files in production
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
    console.log("Serving static production assets from dist/");
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Express full-stack server running on http://localhost:${PORT}`);
  });
}

startServer();
