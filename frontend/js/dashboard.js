const API_URL = "http://localhost:4000/api";
const token = localStorage.getItem("token");
let selectedProduct = null;

if (!token) {
  window.location.href = "index.html";
}

function logout() {
  localStorage.removeItem("token");
  window.location.href = "index.html";
}

// Profile
async function getProfile() {
  const res = await fetch(`${API_URL}/customers/profile`, { headers: { Authorization: `Bearer ${token}` } });
  const data = await res.json();
  if (res.ok) {
    document.getElementById("name").textContent = data.name;
    document.getElementById("email").textContent = data.email;
    document.getElementById("phone").textContent = data.phone;
    document.getElementById("address").textContent = data.address;
  }
}

// Products
async function getProducts() {
  const res = await fetch(`${API_URL}/products`);
  const products = await res.json();
  const container = document.getElementById("productsList");
  container.innerHTML = products.map(p => `
    <div class="product-card" onclick="showProduct(${p.product_id})">
      <h3>${p.name}</h3>
      <p>₹${p.price}</p>
      <p>Stock: ${p.stock}</p>
    </div>
  `).join('');
}

// Show product modal
async function showProduct(id) {
  const res = await fetch(`${API_URL}/products/${id}`);
  const product = await res.json();
  selectedProduct = product;
  document.getElementById("modalProductName").textContent = product.name;
  document.getElementById("modalProductCategory").textContent = product.category;
  document.getElementById("modalProductPrice").textContent = product.price;
  document.getElementById("modalProductStock").textContent = product.stock;
  document.getElementById("modalQuantity").max = product.stock;
  document.getElementById("productModal").style.display = "block";
}

function closeModal() {
  document.getElementById("productModal").style.display = "none";
}

// Place order & payment
async function placeOrder() {
  const quantity = parseInt(document.getElementById("modalQuantity").value);
  const upiId = document.getElementById("upiId").value.trim();

  // Validate UPI ID
  if (!upiId || (!upiId.endsWith("@oksbi") && !upiId.endsWith("@hdfc"))) {
    alert("Please enter a valid UPI ID ending with @oksbi or @hdfc");
    return;
  }

  if (quantity < 1 || quantity > selectedProduct.stock) {
    alert("Invalid quantity");
    return;
  }

  // Create order
  const resOrder = await fetch(`${API_URL}/orders`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
    body: JSON.stringify({ items: [{ product_id: selectedProduct.product_id, quantity }] })
  });
  const orderData = await resOrder.json();
  if (!resOrder.ok) { alert(orderData.message); return; }
  
  // Record payment
  const resPay = await fetch(`${API_URL}/payments`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
    body: JSON.stringify({ order_id: orderData.orderId, amount: selectedProduct.price*quantity, method: "UPI", upi_id: upiId })
  });
  const payData = await resPay.json();
  if (!resPay.ok) { alert(payData.message); return; }

  alert("Order Placed Successfully!");
  closeModal();
  getOrders();
}

// Orders
async function getOrders() {
  const res = await fetch(`${API_URL}/orders`, { headers: { Authorization: `Bearer ${token}` } });
  const orders = await res.json();
  const container = document.getElementById("ordersList");
  if (orders.length === 0) { container.innerHTML = "<p>No orders yet.</p>"; return; }

  container.innerHTML = "";
  for (const order of orders) {
    const resItems = await fetch(`${API_URL}/orders/${order.order_id}`, { headers: { Authorization: `Bearer ${token}` } });
    const dataItems = await resItems.json();
    
    // Fetch payment
    const resPayments = await fetch(`${API_URL}/payments`, { headers: { Authorization: `Bearer ${token}` } });
    const payments = await resPayments.json();
    const pay = payments.find(p => p.order_id === order.order_id);

    container.innerHTML += `
      <div class="order">
        <p><strong>Order ID:</strong> ${order.order_id}</p>
        ${dataItems.items.map(item => `<div class="order-item">${item.name} x ${item.quantity} - ₹${item.price}</div>`).join('')}
        <div class="payment">
          <p><strong>Payment:</strong> ₹${pay?.amount} via ${pay?.method}</p>
        </div>
      </div>
    `;
  }
}

// Load all
document.addEventListener("DOMContentLoaded", () => {
  getProfile();
  getProducts();
  getOrders();
});
