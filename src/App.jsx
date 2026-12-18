
import { useEffect, useMemo, useState } from "react";
import {
  signInWithEmailAndPassword,
  onAuthStateChanged,
  signOut,
} from "firebase/auth";
import {
  addDoc,
  collection,
  deleteDoc,
  deleteField,
  doc,
  getDoc,
  onSnapshot,
  serverTimestamp,
  setDoc,
  updateDoc,
} from "firebase/firestore";
import {
  Activity, Bell, Boxes, Check, ClipboardList, Droplets,
  LayoutDashboard, LogOut, Menu, Package, Plus, Search, ShieldCheck,
  ShoppingBag, Users, Wrench, X, Pencil, Trash2, RefreshCw,
  Ban, Eye, Filter,
} from "lucide-react";
import { auth, db } from "./firebase";

const sections = [
  ["overview", "Overview", LayoutDashboard],
  ["products", "Products", Package],
  ["dealer_pricing", "Dealer Pricing", Boxes],
  ["orders", "Orders", ShoppingBag],
  ["customers", "Customers", Users],
  ["dealers", "Dealers", ShieldCheck],
  ["dealer_orders", "Dealer orders", ClipboardList],
  ["services", "Service desk", Wrench],
  ["notifications", "Notifications", Bell],
];

const money = (value) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(Number(value || 0));

const dateText = (value) => {
  if (!value) return "—";
  const date = value?.toDate ? value.toDate() : new Date(value);
  return Number.isNaN(date.getTime())
    ? "—"
    : date.toLocaleString("en-IN");
};

function useCollection(collectionName, enabled = true) {
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(enabled);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!enabled) return undefined;

    setLoading(true);
    setError("");

    const ref = collection(db, collectionName);

    const unsub = onSnapshot(
      ref,
      (snapshot) => {
        setRows(
          snapshot.docs.map((item) => ({
            id: item.id,
            ...item.data(),
          }))
        );
        setLoading(false);
      },
      (err) => {
        console.error(`Firestore ${collectionName}:`, err);
        setError(err.message || `Unable to read ${collectionName}`);
        setLoading(false);
      }
    );

    return unsub;
  }, [collectionName, enabled]);

  return { rows, loading, error };
}

function Login({ onLogin }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function submit(event) {
    event.preventDefault();
    setBusy(true);
    setError("");

    try {
      await onLogin(email.trim(), password);
    } catch (err) {
      setError(
        err.code === "permission-denied"
          ? "Your account could not be verified as an admin. Check your Firestore role and security rules."
          : "Login failed. Check your email and password."
      );
      console.error(err);
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="login-wrap">
      <form className="login-card" onSubmit={submit}>
        <div className="brand-mark">
          <Droplets size={27} />
        </div>
        <p className="eyebrow">CALIFNCO MANAGEMENT</p>
        <h1>Admin sign in</h1>
        <p className="muted">
          Sign in with the account assigned the admin role.
        </p>

        <label>Email address</label>
        <input
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="admin@example.com"
          required
        />

        <label>Password</label>
        <input
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="Your password"
          required
        />

        {error && <div className="alert error">{error}</div>}

        <button className="primary full" disabled={busy}>
          {busy ? "Signing in..." : "Sign in"}
        </button>

        <p className="tiny muted">
          Access is checked against the users collection in Firestore.
        </p>
      </form>
    </main>
  );
}

function Stat({ title, value, detail, icon: Icon }) {
  return (
    <article className="stat-card">
      <div className="stat-top">
        <span>{title}</span>
        <span className="stat-icon">
          <Icon size={18} />
        </span>
      </div>
      <strong>{value}</strong>
      <small>{detail}</small>
    </article>
  );
}

function Modal({ title, onClose, children }) {
  return (
    <div
      className="modal-backdrop"
      onMouseDown={(e) =>
        e.target === e.currentTarget && onClose()
      }
    >
      <section className="modal">
        <div className="modal-head">
          <h3>{title}</h3>
          <button className="icon-btn" onClick={onClose}>
            <X size={18} />
          </button>
        </div>
        {children}
      </section>
    </div>
  );
}

function ProductForm({ initial, onSave, onClose }) {
  const [form, setForm] = useState({
    name: initial?.name || "",
    description: initial?.description || "",
    imageUrl: initial?.imageUrl || "",
    price: initial?.price ?? "",
    dealerPrice: initial?.dealerPrice ?? "",
    category: initial?.category || "RO",
    stock: initial?.stock ?? 0,
    active: initial?.active ?? true,
  });

  const [busy, setBusy] = useState(false);

  const change = (key, value) =>
    setForm((old) => ({ ...old, [key]: value }));

  async function submit(e) {
    e.preventDefault();
    setBusy(true);

    try {
      await onSave({
        ...form,
        price: Number(form.price),
        dealerPrice: Number(form.dealerPrice || 0),
        stock: Number(form.stock),
        active: Boolean(form.active),
      });

      onClose();
    } finally {
      setBusy(false);
    }
  }

  return (
    <Modal
      title={initial ? "Edit product" : "Add product"}
      onClose={onClose}
    >
      <form className="form-grid" onSubmit={submit}>
        <label>
          Product name
          <input
            value={form.name}
            onChange={(e) => change("name", e.target.value)}
            required
          />
        </label>

        <label>
          Category
          <input
            value={form.category}
            onChange={(e) => change("category", e.target.value)}
            required
          />
        </label>

        <label>
          Retail price (INR)
          <input
            type="number"
            min="0"
            value={form.price}
            onChange={(e) => change("price", e.target.value)}
            required
          />
        </label>

        <label>
          Dealer price (INR)
          <input
            type="number"
            min="0"
            value={form.dealerPrice}
            onChange={(e) => change("dealerPrice", e.target.value)}
          />
        </label>

        <label>
          Stock
          <input
            type="number"
            min="0"
            value={form.stock}
            onChange={(e) => change("stock", e.target.value)}
            required
          />
        </label>

        <label>
          Image URL
          <input
            value={form.imageUrl}
            onChange={(e) => change("imageUrl", e.target.value)}
            placeholder="https://..."
          />
        </label>

        <label className="wide">
          Description
          <textarea
            rows="3"
            value={form.description}
            onChange={(e) => change("description", e.target.value)}
          />
        </label>

        <label className="check-line wide">
          <input
            type="checkbox"
            checked={form.active}
            onChange={(e) => change("active", e.target.checked)}
          />
          Product is active
        </label>

        <div className="modal-actions wide">
          <button
            type="button"
            className="secondary"
            onClick={onClose}
          >
            Cancel
          </button>
          <button className="primary" disabled={busy}>
            {busy ? "Saving..." : "Save product"}
          </button>
        </div>
      </form>
    </Modal>
  );
}

function DataTable({
  columns,
  rows,
  loading,
  error,
  empty = "No records found.",
}) {
  if (loading) {
    return (
      <div className="state">
        <RefreshCw className="spin" /> Loading records...
      </div>
    );
  }

  if (error) {
    return (
      <div className="alert error">
        {error}
        <p className="tiny">
          If this is a permission error, the Firestore rules need
          to grant admin read access to this collection.
        </p>
      </div>
    );
  }

  if (!rows.length) {
    return <div className="state">{empty}</div>;
  }

  return (
    <div className="table-scroll">
      <table>
        <thead>
          <tr>
            {columns.map((c) => (
              <th key={c.label}>{c.label}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.id}>
              {columns.map((c) => (
                <td key={c.label}>
                  {c.render
                    ? c.render(row)
                    : String(row[c.key] ?? "—")}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function orderItems(order) {
  const source =
    order.items || order.products || order.cartItems || [];

  if (Array.isArray(source)) return source;

  if (source && typeof source === "object") {
    return Object.entries(source).map(([key, value]) => ({
      id: key,
      ...(typeof value === "object" && value !== null
        ? value
        : { name: key, quantity: value }),
    }));
  }

  return [];
}

function addressText(address) {
  if (!address) return "Not provided";
  if (typeof address === "string") return address;

  return [
    address.name,
    address.addressLine1 || address.address || address.street,
    address.addressLine2,
    address.city,
    address.district,
    address.state,
    address.postalCode || address.pincode || address.zip,
    address.phone,
  ]
    .filter(Boolean)
    .join(", ") || "Not provided";
}

function OrderDetails({ order, customer, onClose }) {
  const items = orderItems(order);
  const address =
    order.shippingAddress || order.deliveryAddress || order.address;
  const history = Array.isArray(order.statusHistory)
    ? order.statusHistory
    : [];
  const total =
    order.total ?? order.totalAmount ?? order.amount ?? 0;

  return (
    <Modal
      title={`Order details · ${order.id.slice(0, 12)}`}
      onClose={onClose}
    >
      <div className="order-detail-grid">
        <section className="order-detail-card">
          <h4>Order information</h4>
          <p>
            <span>Order ID</span>
            <b>{order.id}</b>
          </p>
          <p>
            <span>Order date</span>
            <b>{dateText(order.createdAt)}</b>
          </p>
          <p>
            <span>Last updated</span>
            <b>{dateText(order.updatedAt)}</b>
          </p>
          <p>
            <span>Status</span>
            <b className="status">{order.status || "Pending"}</b>
          </p>
          <p>
            <span>Payment status</span>
            <b>{order.paymentStatus || "Not specified"}</b>
          </p>
          <p>
            <span>Payment method</span>
            <b>{order.paymentMethod || "Not specified"}</b>
          </p>
        </section>

        <section className="order-detail-card">
          <h4>Customer information</h4>
          <p>
            <span>Name</span>
            <b>
              {order.customerName || customer?.name || "Not provided"}
            </b>
          </p>
          <p>
            <span>Email</span>
            <b>
              {order.customerEmail || customer?.email || "Not provided"}
            </b>
          </p>
          <p>
            <span>Phone</span>
            <b>
              {order.phone ||
                order.customerPhone ||
                customer?.phone ||
                "Not provided"}
            </b>
          </p>
          <p className="address-line">
            <span>Delivery address</span>
            <b>{addressText(address)}</b>
          </p>
        </section>
      </div>

      <div className="order-detail-card order-items-card">
        <h4>Products ordered</h4>

        {items.length ? (
          <div className="table-scroll">
            <table>
              <thead>
                <tr>
                  <th>Product</th>
                  <th>Quantity</th>
                  <th>Unit price</th>
                  <th>Subtotal</th>
                </tr>
              </thead>
              <tbody>
                {items.map((item, index) => {
                  const name =
                    item.name ||
                    item.productName ||
                    item.title ||
                    item.product?.name ||
                    `Item ${index + 1}`;

                  const quantity = Number(
                    item.quantity ?? item.qty ?? item.count ?? 1
                  );

                  const price = Number(
                    item.price ??
                    item.unitPrice ??
                    item.product?.price ??
                    0
                  );

                  const subtotal = Number(
                    item.subtotal ?? item.total ?? quantity * price
                  );

                  return (
                    <tr key={item.id || item.productId || index}>
                      <td>{name}</td>
                      <td>{quantity}</td>
                      <td>{money(price)}</td>
                      <td>{money(subtotal)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="muted">
            No item breakdown was found in this order document.
          </p>
        )}

        <div className="order-total">
          <span>Order total</span>
          <strong>{money(total)}</strong>
        </div>
      </div>

      <div className="order-detail-card order-history">
        <h4>Order timeline</h4>

        {history.length ? (
          history.map((entry, index) => (
            <p key={entry.id || index}>
              <span>
                {dateText(
                  entry.updatedAt ||
                  entry.createdAt ||
                  entry.timestamp
                )}
              </span>
              <b>{entry.status || entry.note || "Order update"}</b>
            </p>
          ))
        ) : (
          <>
            <p>
              <span>{dateText(order.createdAt)}</span>
              <b>Order created</b>
            </p>
            {order.updatedAt && (
              <p>
                <span>{dateText(order.updatedAt)}</span>
                <b>
                  Last updated: {order.status || "Status updated"}
                </b>
              </p>
            )}
            <p className="tiny muted">
              Earlier status changes are not available unless your
              order documents store a statusHistory array.
            </p>
          </>
        )}
      </div>

      <div className="modal-actions">
        <button className="secondary" onClick={onClose}>
          Close
        </button>
      </div>
    </Modal>
  );
}

function OrdersPanel({ orders, customers, onUpdate }) {
  const [term, setTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [paymentFilter, setPaymentFilter] = useState("All");
  const [selectedOrder, setSelectedOrder] = useState(null);

  const orderRows = Array.isArray(orders)
    ? orders
    : Array.isArray(orders?.rows)
      ? orders.rows
      : [];

  const ordersLoading = Boolean(orders?.loading);
  const ordersError = orders?.error || "";
  const customerRows = Array.isArray(customers) ? customers : [];

  const customerMap = useMemo(
    () =>
      new Map(
        customerRows.map((customer) => [customer.id, customer])
      ),
    [customerRows]
  );

  const filteredOrders = useMemo(() => {
    const needle = term.trim().toLowerCase();

    return [...orderRows]
      .filter((order) => {
        const customer = customerMap.get(order.customerId);

        const searchable = [
          order.id,
          order.customerName,
          order.customerEmail,
          order.customerId,
          order.phone,
          order.customerPhone,
          customer?.name,
          customer?.email,
          customer?.phone,
        ]
          .filter(Boolean)
          .join(" ")
          .toLowerCase();

        const status = String(
          order.status || "Pending"
        ).toLowerCase();

        const payment = String(
          order.paymentStatus || "Not specified"
        ).toLowerCase();

        return (
          (!needle || searchable.includes(needle)) &&
          (statusFilter === "All" ||
            status === statusFilter.toLowerCase()) &&
          (paymentFilter === "All" ||
            payment === paymentFilter.toLowerCase())
        );
      })
      .sort((a, b) => {
        const aTime = a.createdAt?.seconds
          ? a.createdAt.seconds * 1000
          : new Date(a.createdAt || 0).getTime();

        const bTime = b.createdAt?.seconds
          ? b.createdAt.seconds * 1000
          : new Date(b.createdAt || 0).getTime();

        return bTime - aTime;
      });
  }, [
    orderRows,
    customerMap,
    term,
    statusFilter,
    paymentFilter,
  ]);

  const statuses = [
    "Pending",
    "Confirmed",
    "Processing",
    "Shipped",
    "Delivered",
    "Cancelled",
  ];

  const paymentStatuses = [
    ...new Set(
      orderRows.map(
        (order) => order.paymentStatus || "Not specified"
      )
    ),
  ];

  const totalValue = filteredOrders.reduce(
    (sum, order) =>
      sum +
      Number(
        order.total ?? order.totalAmount ?? order.amount ?? 0
      ),
    0
  );

  return (
    <>
      <div className="orders-summary">
        <div>
          <span>Matching orders</span>
          <strong>{filteredOrders.length}</strong>
        </div>
        <div>
          <span>Displayed order value</span>
          <strong>{money(totalValue)}</strong>
        </div>
        <div>
          <span>Pending orders</span>
          <strong>
            {
              filteredOrders.filter(
                (order) =>
                  String(order.status || "Pending").toLowerCase() ===
                  "pending"
              ).length
            }
          </strong>
        </div>
      </div>

      <div className="orders-toolbar">
        <label className="orders-search">
          <Search size={17} />
          <input
            value={term}
            onChange={(event) => setTerm(event.target.value)}
            placeholder="Search order ID, customer, email or phone"
          />
        </label>

        <label className="orders-filter">
          <Filter size={15} />
          <select
            value={statusFilter}
            onChange={(event) => setStatusFilter(event.target.value)}
          >
            <option value="All">All order statuses</option>
            {statuses.map((status) => (
              <option key={status}>{status}</option>
            ))}
          </select>
        </label>

        <label className="orders-filter">
          <select
            value={paymentFilter}
            onChange={(event) => setPaymentFilter(event.target.value)}
          >
            <option value="All">All payment statuses</option>
            {paymentStatuses.map((status) => (
              <option key={status} value={status}>
                {status}
              </option>
            ))}
          </select>
        </label>
      </div>

      {ordersLoading ? (
        <div className="state">
          <RefreshCw className="spin" /> Loading orders...
        </div>
      ) : ordersError ? (
        <div className="alert error">{ordersError}</div>
      ) : !filteredOrders.length ? (
        <div className="state">
          No orders match your search or filters.
        </div>
      ) : (
        <div className="table-scroll orders-table-wrap">
          <table className="orders-table">
            <thead>
              <tr>
                <th>Order ID</th>
                <th>Customer</th>
                <th>Items</th>
                <th>Amount</th>
                <th>Payment</th>
                <th>Order status</th>
                <th>Date</th>
                <th>Details</th>
              </tr>
            </thead>

            <tbody>
              {filteredOrders.map((order) => {
                const customer = customerMap.get(order.customerId);

                const itemCount = orderItems(order).reduce(
                  (sum, item) =>
                    sum +
                    Number(
                      item.quantity ??
                      item.qty ??
                      item.count ??
                      1
                    ),
                  0
                );

                return (
                  <tr key={order.id}>
                    <td>
                      <b className="order-id">
                        {order.id.slice(0, 12)}
                      </b>
                    </td>

                    <td>
                      <div className="order-customer">
                        <b>
                          {order.customerName ||
                            customer?.name ||
                            "Customer"}
                        </b>
                        <small>
                          {order.customerEmail ||
                            customer?.email ||
                            order.customerId ||
                            "No email"}
                        </small>
                      </div>
                    </td>

                    <td>{itemCount || "—"}</td>

                    <td>
                      <b>
                        {money(
                          order.total ??
                          order.totalAmount ??
                          order.amount
                        )}
                      </b>
                    </td>

                    <td>
                      <span className="payment-label">
                        {order.paymentStatus ||
                          order.paymentMethod ||
                          "Not specified"}
                      </span>
                    </td>

                    <td>
                      <select
                        className="status-select"
                        value={order.status || "Pending"}
                        onChange={(event) =>
                          onUpdate(order.id, event.target.value)
                        }
                        aria-label={`Update order ${order.id} status`}
                      >
                        {statuses.map((status) => (
                          <option key={status}>{status}</option>
                        ))}
                      </select>
                    </td>

                    <td>{dateText(order.createdAt)}</td>

                    <td>
                      <button
                        className="mini view-order"
                        onClick={() => setSelectedOrder(order)}
                      >
                        <Eye size={14} /> View
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {selectedOrder && (
        <OrderDetails
          order={selectedOrder}
          customer={customerMap.get(selectedOrder.customerId)}
          onClose={() => setSelectedOrder(null)}
        />
      )}
    </>
  );
}

function App() {
  const [user, setUser] = useState(null);
  const [authReady, setAuthReady] = useState(false);
  const [section, setSection] = useState("overview");
  const [profile, setProfile] = useState(null);
  const [authError, setAuthError] = useState("");
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [notice, setNotice] = useState("");
  const [productModal, setProductModal] = useState(null);

  const [dealerPriceDrafts, setDealerPriceDrafts] = useState({});
  const [savingDealerPrice, setSavingDealerPrice] = useState("");

  const products = useCollection("products", !!user);
  const dealerPrices = useCollection("dealer_prices", !!user);
  const orders = useCollection("orders", !!user);
  const customers = useCollection("users", !!user);
  const services = useCollection("service_bookings", !!user);
  const dealers = useCollection("dealer_applications", !!user);
  const dealerOrders = useCollection("dealer_orders", !!user);
  const notifications = useCollection("notifications", !!user);

  const productRows = useMemo(() => {
    const priceMap = new Map(
      dealerPrices.rows.map((item) => [
        item.id,
        item.dealerPrice,
      ])
    );

    return products.rows.map((product) => ({
      ...product,
      dealerPrice: priceMap.get(product.id) ?? 0,
    }));
  }, [products.rows, dealerPrices.rows]);

  useEffect(
    () =>
      onAuthStateChanged(auth, async (current) => {
        setUser(current);
        setProfile(null);

        if (current) {
          try {
            const snap = await getDoc(
              doc(db, "users", current.uid)
            );

            if (!snap.exists() || snap.data().role !== "admin") {
              await signOut(auth);
              setAuthError(
                "This account does not have the admin role in Firestore."
              );
            } else {
              setProfile(snap.data());
              setAuthError("");
            }
          } catch (err) {
            console.error(err);
            setAuthError(
              "Could not verify admin access. Check Firestore rules."
            );
            await signOut(auth);
          }
        }

        setAuthReady(true);
      }),
    []
  );

  async function login(email, password) {
    const credential = await signInWithEmailAndPassword(
      auth,
      email,
      password
    );

    const snap = await getDoc(
      doc(db, "users", credential.user.uid)
    );

    if (!snap.exists() || snap.data().role !== "admin") {
      await signOut(auth);
      throw new Error("Not an admin");
    }

    setProfile(snap.data());
  }

  async function saveProduct(data) {
    const { dealerPrice, ...productData } = data;
    const numericDealerPrice = Number(dealerPrice || 0);

    if (productModal?.id) {
      await updateDoc(
        doc(db, "products", productModal.id),
        {
          ...productData,
          dealerPrice: deleteField(),
          updatedAt: serverTimestamp(),
        }
      );

      await setDoc(
        doc(db, "dealer_prices", productModal.id),
        {
          productId: productModal.id,
          dealerPrice: numericDealerPrice,
          updatedAt: serverTimestamp(),
        },
        { merge: true }
      );
    } else {
      const productRef = await addDoc(
        collection(db, "products"),
        {
          ...productData,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        }
      );

      await setDoc(
        doc(db, "dealer_prices", productRef.id),
        {
          productId: productRef.id,
          dealerPrice: numericDealerPrice,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        }
      );
    }

    setNotice("Product and dealer price saved successfully.");
  }

  async function saveDealerPrice(product) {
    const enteredValue =
      dealerPriceDrafts[product.id] ??
      String(product.dealerPrice || "");

    const numericPrice = Number(enteredValue);

    if (
      enteredValue === "" ||
      !Number.isFinite(numericPrice) ||
      numericPrice <= 0
    ) {
      window.alert("Please enter a valid dealer price greater than zero.");
      return;
    }

    if (numericPrice > Number(product.price || 0)) {
      const confirmed = window.confirm(
        "The dealer price is higher than the retail price. Do you want to continue?"
      );

      if (!confirmed) return;
    }

    setSavingDealerPrice(product.id);

    try {
      await setDoc(
        doc(db, "dealer_prices", product.id),
        {
          productId: product.id,
          dealerPrice: numericPrice,
          updatedAt: serverTimestamp(),
          updatedBy: user.uid,
        },
        { merge: true }
      );

      setDealerPriceDrafts((old) => ({
        ...old,
        [product.id]: String(numericPrice),
      }));

      setNotice(
        `Dealer price updated successfully for ${product.name}.`
      );
    } catch (err) {
      console.error("Dealer price update failed:", err);
      setNotice(`Dealer price update failed: ${err.message}`);
    } finally {
      setSavingDealerPrice("");
    }
  }

  async function removeProduct(item) {
    if (
      !window.confirm(
        `Delete "${item.name || "this product"}"?`
      )
    ) {
      return;
    }

    await deleteDoc(doc(db, "products", item.id));
    await deleteDoc(doc(db, "dealer_prices", item.id));

    setNotice("Product and its dealer price deleted.");
  }

  async function updateRecord(
    collectionName,
    id,
    data,
    successText
  ) {
    await updateDoc(
      doc(db, collectionName, id),
      {
        ...data,
        updatedAt: serverTimestamp(),
      }
    );

    setNotice(successText);
  }

async function approveDealerOrder(order) {
  try {
    if (order.status === "approved") {
      setNotice("This dealer order is already approved.");
      return;
    }

    const items = orderItems(order);

    if (!items.length) {
      throw new Error("No products found in this dealer order.");
    }

    let total = 0;
    const approvedItems = [];

    for (const item of items) {
      const productId = item.productId || item.id;
      const quantity = Number(item.quantity || item.qty || 0);

      if (!productId || quantity <= 0) {
        throw new Error("Invalid product or quantity in dealer order.");
      }

      const priceDoc = await getDoc(
        doc(db, "dealer_prices", productId)
      );

      if (!priceDoc.exists()) {
        throw new Error(
          `Dealer price not found for ${item.name || productId}.`
        );
      }

      const unitPrice = Number(
        priceDoc.data().dealerPrice || 0
      );

      if (!Number.isFinite(unitPrice) || unitPrice <= 0) {
        throw new Error(
          `Invalid wholesale price for ${item.name || productId}.`
        );
      }

      const lineTotal = unitPrice * quantity;
      total += lineTotal;

      approvedItems.push({
        ...item,
        productId,
        quantity,
        unitPrice,
        lineTotal,
      });
    }

    await updateDoc(
      doc(db, "dealer_orders", order.id),
      {
        items: approvedItems,
        total,
        status: "approved",
        paymentStatus: "pending",
        reviewedAt: serverTimestamp(),
        reviewedBy: user.uid,
        updatedAt: serverTimestamp(),
      }
    );

    setNotice(
      `Dealer order approved. Total: ${money(total)}. Payment is pending.`
    );
  } catch (error) {
    console.error("Dealer order approval failed:", error);
    setNotice(`Approval failed: ${error.message}`);
  }
}


  
async function createNotification() {
  const title = window.prompt("Notification title:");
  if (!title?.trim()) return;

  const message = window.prompt("Notification message:");
  if (!message?.trim()) return;

  const recipientId = window.prompt(
    "Enter customer Firebase UID, or type all to notify everyone:",
    "all"
  );

  if (!recipientId?.trim()) return;

  try {
    await addDoc(collection(db, "notifications"), {
      title: title.trim(),
      message: message.trim(),
      recipientId: recipientId.trim(),
      createdAt: serverTimestamp(),
      createdBy: user.uid,
      active: true,
    });

    setNotice("Notification created successfully.");
  } catch (error) {
    setNotice(`Notification failed: ${error.message}`);
  }
}


  const customerRows = useMemo(
    () => customers.rows.filter((x) => x.role === "customer"),
    [customers.rows]
  );

  const revenue = useMemo(
    () =>
      orders.rows.reduce((sum, x) => {
        const status = String(x.status || "").toLowerCase();

        if (
          ["cancelled", "rejected", "failed"].includes(status)
        ) {
          return sum;
        }

        return (
          sum +
          Number(x.total ?? x.totalAmount ?? x.amount ?? 0)
        );
      }, 0),
    [orders.rows]
  );

  const title =
    sections.find((x) => x[0] === section)?.[1] || "Overview";

  const filterRows = (rows) =>
    rows.filter((r) =>
      JSON.stringify(r).toLowerCase().includes(search.toLowerCase())
    );

  if (!authReady) {
    return <div className="state full-state">Checking session...</div>;
  }

  if (!user) {
    return <Login onLogin={login} />;
  }

  const allErrors = [
    products.error,
    dealerPrices.error,
    orders.error,
    customers.error,
    services.error,
    dealers.error,
    dealerOrders.error,
    notifications.error,
  ].filter(Boolean);

  const sectionBody = () => {
    if (section === "overview") {
      return (
        <>
          <div className="welcome">
            <div>
              <p className="eyebrow">BUSINESS SUMMARY</p>
              <h2>Welcome back</h2>
              <p className="muted">
                Here's what's happening with your Califnco store.
              </p>
            </div>
            <span className="date-pill">
              {new Date().toLocaleDateString("en-IN", {
                dateStyle: "medium",
              })}
            </span>
          </div>

          <div className="stats-grid">
            <Stat
              title="Products"
              value={products.rows.length}
              detail="In product catalogue"
              icon={Boxes}
            />
            <Stat
              title="Orders"
              value={orders.rows.length}
              detail="All recorded orders"
              icon={ShoppingBag}
            />
            <Stat
              title="Customers"
              value={customerRows.length}
              detail="Customer accounts"
              icon={Users}
            />
            <Stat
              title="Service bookings"
              value={services.rows.length}
              detail="Service requests"
              icon={Wrench}
            />
            <Stat
              title="Order value"
              value={money(revenue)}
              detail="Based on available order totals"
              icon={Activity}
            />
            <Stat
              title="Dealer applications"
              value={dealers.rows.length}
              detail="In dealer_applications"
              icon={ShieldCheck}
            />
          </div>

          <div className="panel">
            <div className="panel-head">
              <div>
                <h3>Recent orders</h3>
                <p className="muted">
                  Latest documents from Firestore
                </p>
              </div>
              <button
                className="text-btn"
                onClick={() => setSection("orders")}
              >
                View all
              </button>
            </div>

            <DataTable
              loading={orders.loading}
              error={orders.error}
              rows={[...orders.rows]
                .sort(
                  (a, b) =>
                    (b.createdAt?.seconds || 0) -
                    (a.createdAt?.seconds || 0)
                )
                .slice(0, 5)}
              columns={[
                {
                  label: "Order ID",
                  render: (r) => r.id.slice(0, 10),
                },
                {
                  label: "Customer",
                  render: (r) =>
                    r.customerName ||
                    r.customerEmail ||
                    r.customerId ||
                    "—",
                },
                {
                  label: "Amount",
                  render: (r) =>
                    money(r.total ?? r.totalAmount ?? r.amount),
                },
                {
                  label: "Status",
                  render: (r) => (
                    <span className="status">
                      {r.status || "Pending"}
                    </span>
                  ),
                },
                {
                  label: "Created",
                  render: (r) => dateText(r.createdAt),
                },
              ]}
            />
          </div>
        </>
      );
    }

    if (section === "products") {
      return (
        <div className="panel">
          <div className="panel-head">
            <div>
              <h3>Product catalogue</h3>
              <p className="muted">
                Manage the products stored in Firestore.
              </p>
            </div>

            <button
              className="primary"
              onClick={() => setProductModal({})}
            >
              <Plus size={16} /> Add product
            </button>
          </div>

          <DataTable
            loading={products.loading || dealerPrices.loading}
            error={products.error || dealerPrices.error}
            rows={filterRows(productRows)}
            columns={[
              {
                label: "Product",
                render: (r) => (
                  <div className="product-cell">
                    {r.imageUrl ? (
                      <img src={r.imageUrl} alt="" />
                    ) : (
                      <div className="image-placeholder">
                        <Package size={18} />
                      </div>
                    )}
                    <div>
                      <b>{r.name || "Unnamed product"}</b>
                      <small>{r.category || "—"}</small>
                    </div>
                  </div>
                ),
              },
              {
                label: "Retail price",
                render: (r) => money(r.price),
              },
              {
                label: "Dealer price",
                render: (r) => money(r.dealerPrice),
              },
              { label: "Stock", key: "stock" },
              {
                label: "Status",
                render: (r) => (
                  <span
                    className={`status ${
                      r.active === false ? "off" : ""
                    }`}
                  >
                    {r.active === false ? "Inactive" : "Active"}
                  </span>
                ),
              },
              {
                label: "Actions",
                render: (r) => (
                  <div className="actions">
                    <button
                      className="icon-btn"
                      title="Edit"
                      onClick={() => setProductModal(r)}
                    >
                      <Pencil size={16} />
                    </button>
                    <button
                      className="icon-btn danger-text"
                      title="Delete"
                      onClick={() => removeProduct(r)}
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                ),
              },
            ]}
          />
        </div>
      );
    }

    // Dedicated dealer pricing page
    if (section === "dealer_pricing") {
      return (
        <div className="panel">
          <div className="panel-head">
            <div>
              <h3>Dealer pricing management</h3>
              <p className="muted">
                Set wholesale prices separately from customer retail prices.
              </p>
            </div>
          </div>

          <div className="alert info">
            Retail prices are read-only here. Updating a dealer price
            does not change the customer price.
          </div>

          <DataTable
            loading={products.loading || dealerPrices.loading}
            error={products.error || dealerPrices.error}
            rows={filterRows(productRows)}
            empty="No products available for dealer pricing."
            columns={[
              {
                label: "Product",
                render: (r) => (
                  <div className="product-cell">
                    {r.imageUrl ? (
                      <img src={r.imageUrl} alt="" />
                    ) : (
                      <div className="image-placeholder">
                        <Package size={18} />
                      </div>
                    )}
                    <div>
                      <b>{r.name || "Unnamed product"}</b>
                      <small>{r.category || "—"}</small>
                    </div>
                  </div>
                ),
              },
              {
                label: "Customer retail price",
                render: (r) => money(r.price),
              },
              {
                label: "Dealer price",
                render: (r) => (
                  <input
                    type="number"
                    min="0.01"
                    step="0.01"
                    style={{ width: "125px" }}
                    value={
                      dealerPriceDrafts[r.id] ??
                      String(r.dealerPrice || "")
                    }
                    placeholder="Enter price"
                    onChange={(e) =>
                      setDealerPriceDrafts((old) => ({
                        ...old,
                        [r.id]: e.target.value,
                      }))
                    }
                  />
                ),
              },
              {
                label: "Current status",
                render: (r) =>
                  Number(r.dealerPrice) > 0 ? (
                    <span className="status">Price set</span>
                  ) : (
                    <span className="status off">Not set</span>
                  ),
              },
              {
                label: "Action",
                render: (r) => (
                  <button
                    className="mini approve"
                    disabled={savingDealerPrice === r.id}
                    onClick={() => saveDealerPrice(r)}
                  >
                    {savingDealerPrice === r.id
                      ? "Saving..."
                      : "Save price"}
                  </button>
                ),
              },
            ]}
          />
        </div>
      );
    }

    if (section === "orders") {
      return (
        <div className="panel">
          <div className="panel-head">
            <div>
              <h3>Customer orders</h3>
              <p className="muted">
                Search, review, filter and manage customer orders.
              </p>
            </div>
          </div>

          <OrdersPanel
            orders={orders}
            customers={customerRows}
            onUpdate={(id, status) =>
              updateRecord(
                "orders",
                id,
                { status },
                "Order status updated successfully."
              )
            }
          />
        </div>
      );
    }

    if (section === "customers") {
      return (
        <div className="panel">
          <div className="panel-head">
            <div>
              <h3>Customers</h3>
              <p className="muted">
                Accounts in the users collection.
              </p>
            </div>
          </div>

          <DataTable
            loading={customers.loading}
            error={customers.error}
            rows={filterRows(customerRows)}
            columns={[
              {
                label: "Name",
                render: (r) => r.name || "—",
              },
              { label: "Email", key: "email" },
              { label: "Phone", key: "phone" },
              { label: "Role", key: "role" },
              {
                label: "Joined",
                render: (r) => dateText(r.createdAt),
              },
            ]}
          />
        </div>
      );
    }

    if (section === "dealers") {
      return (
        <div className="panel">
          <div className="panel-head">
            <div>
              <h3>Dealer applications</h3>
              <p className="muted">
                Reads dealer_applications documents. Approvals update application status.
              </p>
            </div>
          </div>

          <DataTable
            loading={dealers.loading}
            error={dealers.error}
            rows={filterRows(dealers.rows)}
            empty="No dealer applications found in dealer_applications."
            columns={[
              {
                label: "Applicant",
                render: (r) =>
                  r.name ||
                  r.businessName ||
                  r.email ||
                  r.userId ||
                  "—",
              },
              { label: "Email", key: "email" },
              { label: "Phone", key: "phone" },
              { label: "Business", key: "businessName" },
              {
                label: "Status",
                render: (r) => (
                  <span className="status">
                    {r.status || "pending"}
                  </span>
                ),
              },
              {
                label: "Decision",
                render: (r) => (
                  <div className="actions">
                    <button
                      className="mini approve"
                      onClick={() =>
                        updateRecord(
                          "dealer_applications",
                          r.id,
                          {
                            status: "approved",
                            reviewedAt: serverTimestamp(),
                            reviewedBy: user.uid,
                          },
                          "Dealer application approved."
                        )
                      }
                    >
                      <Check size={14} /> Approve
                    </button>

                    <button
                      className="mini reject"
                      onClick={() =>
                        updateRecord(
                          "dealer_applications",
                          r.id,
                          {
                            status: "rejected",
                            reviewedAt: serverTimestamp(),
                            reviewedBy: user.uid,
                          },
                          "Dealer application rejected."
                        )
                      }
                    >
                      <Ban size={14} /> Reject
                    </button>
                  </div>
                ),
              },
            ]}
          />
        </div>
      );
    }

    if (section === "dealer_orders") {
      return (
        <div className="panel">
          <div className="panel-head">
            <div>
              <h3>Dealer orders</h3>
              <p className="muted">
                Review, approve or reject wholesale dealer orders.
              </p>
            </div>
          </div>

          <DataTable
            loading={dealerOrders.loading}
            error={dealerOrders.error}
            rows={filterRows(dealerOrders.rows)}
            empty="No dealer orders found yet."
            columns={[
              {
                label: "Order ID",
                render: (r) => r.id,
              },
              {
                label: "Dealer",
                render: (r) =>
                  r.businessName ||
                  r.dealerName ||
                  r.dealerId ||
                  "—",
              },
              {
                label: "Amount",
                render: (r) =>
                  money(r.total ?? r.totalAmount ?? r.amount),
              },
              {
                label: "Status",
                render: (r) => (
                  <span className="status">
                    {(r.status || "pending_review").replaceAll(
                      "_",
                      " "
                    )}
                  </span>
                ),
              },
              {
                label: "Date",
                render: (r) => dateText(r.createdAt),
              },
              {
                label: "Actions",
                render: (r) => (
                  <div className="actions">
                    <button
                      className="mini approve"
                      disabled={r.status === "approved"}
                     onClick={() => approveDealerOrder(r)}
                    >
                      <Check size={14} /> Approve
                    </button>

                    <button
                      className="mini reject"
                      disabled={r.status === "rejected"}
                      onClick={() =>
                        updateRecord(
                          "dealer_orders",
                          r.id,
                          {
                            status: "rejected",
                            reviewedAt: serverTimestamp(),
                            reviewedBy: user.uid,
                          },
                          "Dealer order rejected."
                        )
                      }
                    >
                      <Ban size={14} /> Reject
                    </button>
                  </div>
                ),
              },
            ]}
          />
        </div>
      );
    }

    if (section === "services") {
      return (
        <div className="panel">
          <div className="panel-head">
            <div>
              <h3>Service desk</h3>
              <p className="muted">
                Review and update customer service bookings.
              </p>
            </div>
          </div>

          <DataTable
            loading={services.loading}
            error={services.error}
            rows={filterRows(services.rows)}
            columns={[
              {
                label: "Booking ID",
                render: (r) => r.id,
              },
              {
                label: "Customer",
                render: (r) => r.customerName || r.customerId || "—",
              },
              { label: "Phone", key: "phone" },
              {
                label: "Service",
                render: (r) => r.serviceType || r.serviceName || "—",
              },
              {
                label: "Date",
                render: (r) =>
                  dateText(r.bookingDate || r.date || r.createdAt),
              },
              {
                label: "Status",
                render: (r) => (
                  <select
                    className="status-select"
                    value={r.status || "Pending"}
                    onChange={(e) =>
                      updateRecord(
                        "service_bookings",
                        r.id,
                        { status: e.target.value },
                        "Service booking updated."
                      )
                    }
                  >
                    <option>Pending</option>
                    <option>Accepted</option>
                    <option>Scheduled</option>
                    <option>Completed</option>
                    <option>Rejected</option>
                  </select>
                ),
              },
            ]}
          />
        </div>
      );
    }

    if (section === "notifications") {
      return (
        <div className="panel">
          <div className="panel-head">
            <div>
              <h3>Notifications</h3>
              <p className="muted">
                Create notification records in Firestore.
              </p>
            </div>

            <button
              className="primary"
              onClick={createNotification}
            >
              <Plus size={16} /> New notification
            </button>
          </div>

          <div className="alert info">
            Creating a Firestore notification record does not itself
            send a push notification. Push delivery needs a trusted
            server or Cloud Function and FCM setup.
          </div>

          <DataTable
            loading={notifications.loading}
            error={notifications.error}
            rows={filterRows(notifications.rows)}
            columns={[
              { label: "Title", key: "title" },
              { label: "Message", key: "message" },
              {
                label: "Active",
                render: (r) => String(r.active ?? true),
              },
              {
                label: "Created",
                render: (r) => dateText(r.createdAt),
              },
            ]}
          />
        </div>
      );
    }

    return null;
  };

  return (
    <div className="app-shell">
      <aside className={`sidebar ${sidebarOpen ? "open" : ""}`}>
        <div className="brand">
          <div className="brand-mark small">
            <Droplets size={22} />
          </div>
          <div>
            <b>CALIFNCO</b>
            <small>ADMIN CONSOLE</small>
          </div>
          <button
            className="mobile-close icon-btn"
            onClick={() => setSidebarOpen(false)}
          >
            <X />
          </button>
        </div>

        <p className="nav-label">WORKSPACE</p>

        <nav>
          {sections.map(([id, label, Icon]) => (
            <button
              key={id}
              className={`nav-item ${
                section === id ? "active" : ""
              }`}
              onClick={() => {
                setSection(id);
                setSidebarOpen(false);
                setSearch("");
              }}
            >
              <Icon size={18} />
              <span>{label}</span>
              {id === "orders" && orders.rows.length > 0 && (
                <i>{orders.rows.length}</i>
              )}
            </button>
          ))}
        </nav>

        <div className="sidebar-bottom">
          <div className="secure">
            <ShieldCheck size={17} />
            <span>Admin verified</span>
          </div>
          <small>Califnco Water Purifier</small>
        </div>
      </aside>

      {sidebarOpen && (
        <button
          className="scrim"
          onClick={() => setSidebarOpen(false)}
          aria-label="Close navigation"
        />
      )}

      <main className="main-area">
        <header className="topbar">
          <button
            className="icon-btn menu-btn"
            onClick={() => setSidebarOpen(true)}
          >
            <Menu />
          </button>

          <div className="crumb">
            Workspace <span>/</span> <b>{title}</b>
          </div>

          <div className="top-actions">
            <div className="admin-avatar">A</div>
            <div className="admin-meta">
              <b>{profile?.name || "Administrator"}</b>
              <small>{user.email}</small>
            </div>
            <button
              className="icon-btn"
              title="Sign out"
              onClick={() => signOut(auth)}
            >
              <LogOut size={18} />
            </button>
          </div>
        </header>

        <section className="content">
          {notice && (
            <div className="alert success">
              {notice}
              <button
                className="icon-btn"
                onClick={() => setNotice("")}
              >
                <X size={16} />
              </button>
            </div>
          )}

          {authError && (
            <div className="alert error">{authError}</div>
          )}

          {section !== "overview" && (
            <div className="page-heading">
              <div>
                <p className="eyebrow">CALIFNCO / MANAGEMENT</p>
                <h1>{title}</h1>
              </div>

              <div className="search-box">
                <Search size={17} />
                <input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search records..."
                />
              </div>
            </div>
          )}

          {allErrors.length > 0 && section === "overview" && (
            <div className="alert info">
              Some sections could not be read because Firestore
              permissions may not yet allow admin access to every
              collection. Open each section to see its specific error.
            </div>
          )}

          {sectionBody()}
        </section>

        <footer className="footer">
          © {new Date().getFullYear()} Califnco · Admin dashboard
        </footer>
      </main>

      {productModal && (
        <ProductForm
          initial={productModal.id ? productModal : null}
          onSave={saveProduct}
          onClose={() => setProductModal(null)}
        />
      )}
    </div>
  );
}

export default App;
