// Data will be loaded from JSON
let courses = [];

// Helpers
const qs = s => document.querySelector(s);
const qsa = s => Array.from(document.querySelectorAll(s));
const storage = (k, v) => v === undefined ? JSON.parse(localStorage.getItem(k) || 'null') : localStorage.setItem(k, JSON.stringify(v));
const plain = (k, v) => v === undefined ? localStorage.getItem(k) : localStorage.setItem(k, v);

function getCart() { return storage('cart') || []; }
function setCart(c) { storage('cart', c); updateCartCount(); }
function getEnrolled() { return storage('enrolledCourses') || []; }
function setEnrolled(e) { storage('enrolledCourses', e); }
function getUsers() { return storage('users') || []; }
function setUsers(u) { storage('users', u); }
function getCurrentUser() { return plain('currentUser') || null; }
function setCurrentUser(u) { plain('currentUser', u); updateAuthLink(); }


// UI
function updateCartCount() { qs('#cartCount') && (qs('#cartCount').textContent = (getCart() || []).length); }
function updateAuthLink() {
  const u = getCurrentUser();
  if (qs('#authLink')) {
    qs('#authLink').textContent = u ? ('Hi, ' + u.split('@')[0]) : 'Login';
    qs('#authLink').href = u ? 'my-courses.html' : 'login.html';
  }
  // Add logout button if logged in
  const logoutBtn = qs('#logoutBtn');
  if (logoutBtn) {
    logoutBtn.style.display = u ? 'inline-block' : 'none';
    logoutBtn.onclick = logoutUser;
  }
}

// Logout function
function logoutUser() {
  plain('currentUser', '');
  localStorage.removeItem('cart'); // ✅ Clear cart on logout
  updateCartCount();
  alert('Logged out successfully');
  location.href = 'index.html';
}

// Theme management
function applyTheme() { const t = plain('theme') || 'light'; if (t === 'dark') { document.documentElement.classList.add('dark-theme'); } else { document.documentElement.classList.remove('dark-theme'); } }
function toggleDarkMode() { const isDark = document.documentElement.classList.toggle('dark-theme'); plain('theme', isDark ? 'dark' : 'light'); }

// Home display
function displayCourses(list) {
  const container = qs('#courseContainer'); if (!container) return;
  container.innerHTML = '';
  list.forEach(c => {
    const el = document.createElement('article'); el.className = 'course-card';
    el.innerHTML = `
      <img class="course-thumb" src="${c.thumbnail}" alt="${c.title}">
      <div class="course-content">
        <div class="course-title">${c.title}</div>
        <div class="course-meta"><div>${c.instructor}</div><div class="price-badge">${c.price === 0 ? 'Free' : '₹' + c.price}</div></div>
        <div class="rating">${'★'.repeat(Math.floor(c.rating))}${'☆'.repeat(5 - Math.floor(c.rating))}</div>
        <div style="display:flex;gap:8px;margin-top:10px">
          <button onclick="goToDetail(${c.id})">View</button>
          <button onclick="addToCart(${c.id})">Add</button>
        </div>
      </div>`;
    container.appendChild(el);
  });
}

// Navigation
function goToDetail(id) { location.href = 'course-detail.html?id=' + id; }
function addToCart(id) {
  // ✅ Require login before adding to cart
  if (!getCurrentUser()) {
    alert('Please log in to add items to your cart.');
    location.href = 'login.html';
    return;
  }

  const itemIndex = courses.findIndex(c => c.id === id);
  if (itemIndex === -1) return alert('Course not found');
  const item = courses[itemIndex];
  const cart = getCart();
  if (cart.find(i => i.id === id)) return alert('Already in cart');
  cart.push(item);
  setCart(cart);
  alert(item.title + ' added to cart');
  // Remove from courses array after adding
  courses.splice(itemIndex, 1);
  displayCourses(courses);
}

// Detail page render
function renderDetail() {
  if (document.body.dataset.page !== 'detail') return;
  const params = new URLSearchParams(location.search); const id = Number(params.get('id'));
  const course = courses.find(c => c.id === id);
  if (!course) { qs('#detailCard').innerHTML = '<p>Course not found</p>'; return; }
  qs('#detailCard').innerHTML = `
    <img src="${course.thumbnail}" class="course-thumb" style="height:260px">
    <h2>${course.title}</h2>
    <div class="course-meta"><div>By ${course.instructor}</div><div class="rating">${'★'.repeat(Math.floor(course.rating))}</div></div>
    <p>${course.description}</p>`;
  qs('#detailAside').innerHTML = `
    <div style="text-align:center">
      <div style="font-size:1.2rem;font-weight:800">${course.price === 0 ? 'Free' : '₹' + course.price}</div>
      <div style="color:var(--muted);margin-top:6px">${course.level || 'All'} • ${course.category}</div>
      <button class="primary" onclick="addToCart(${course.id})" style="width:100%;margin-top:12px">Add to Cart</button>
      <button onclick="enrollNow(${course.id})" style="width:100%;margin-top:8px;background:#eef2ff;color:#0b1220;border-radius:8px;padding:10px;border:none">Enroll Now</button>
    </div>`;
}

// Checkout render & order placement
function renderCheckout() {
  if (document.body.dataset.page !== 'checkout') 
    return;
  const cart = getCart(); 
  const container = qs('#cartItems'); 
  container.innerHTML = ''; let total = 0;
  if (cart.length === 0) container.innerHTML = '<p>Your cart is empty.</p>';
  cart.forEach(c => { total += c.price; 
    const d = document.createElement('div'); d.style.padding = '10px 0'; 
    d.innerHTML = `<div style="display:flex;justify-content:space-between"><div>${c.title}</div><div>${c.price === 0 ? 'Free' : '₹' + c.price}</div></div>`; container.appendChild(d); });
  qs('#orderTotal').textContent = '₹' + total;
  qs('#checkoutForm')?.addEventListener('submit', function (e) { e.preventDefault(); placeOrder(); });
}
function placeOrder() {
  const cart = getCart();
  if (cart.length === 0) return alert('Cart is empty');

  const currentUser = getCurrentUser();
  if (!currentUser) {
    alert('Please log in to place an order.');
    location.href = 'login.html';
    return;
  }

  const id = 'ORD-' + Math.random().toString(36).slice(2, 9).toUpperCase();
  const order = {
    id,
    user: currentUser, // ✅ save which user placed this order
    items: cart,
    total: cart.reduce((s, i) => s + i.price, 0),
    date: new Date().toISOString()
  };

  const orders = storage('orders') || [];
  orders.push(order);
  storage('orders', orders);

  localStorage.removeItem('cart');
  updateCartCount();
  alert('Order placed successfully!');
  location.href = 'success.html?order=' + id;
}

  // remove course from cart
function removeFromCart(id) {
  const cart = getCart().filter(item => item.id !== id);
  setCart(cart);
  renderCheckout(); // Refresh cart display
}

// Override renderCheckout to include remove buttons
const originalRenderCheckout = renderCheckout;
renderCheckout = function() {
  if(document.body.dataset.page !== 'checkout') return;
  const cart = getCart();
  const container = qs('#cartItems');
  container.innerHTML = '';
  let total = 0;

  if(cart.length === 0) {
    container.innerHTML = '<p>Your cart is empty.</p>';
  } else {
    cart.forEach(c => {
      total += c.price;
      const d = document.createElement('div');
      d.style.padding = '10px 0';
      d.innerHTML = `
        <div style="display:flex;justify-content:space-between;align-items:center;">
          <div>${c.title} - ${c.price === 0 ? 'Free' : '₹' + c.price}</div>
          <button class="remove-btn" onclick="removeFromCart(${c.id})">Remove</button>
        </div>
      `;
      container.appendChild(d);
    });
  }

  qs('#orderTotal').textContent = '₹' + total;
  qs('#checkoutForm')?.addEventListener('submit', function(e) {
    e.preventDefault();
    placeOrder();
  });
}

document.addEventListener('DOMContentLoaded', () => {
  renderCheckout();
});

// Success page
function renderSuccess() { if (document.body.dataset.page !== 'success') return; const params = new URLSearchParams(location.search); const id = params.get('order'); qs('#orderId').textContent = id; const orders = storage('orders') || []; const order = (orders || []).find(o => o.id === id); if (order) { qs('#successSummary').innerHTML = `<div style="text-align:left;margin-top:12px"><strong>Items:</strong><ul>${order.items.map(i => `<li>${i.title} - ${i.price === 0 ? 'Free' : '₹' + i.price}</li>`).join('')}</ul><div><strong>Total:</strong> ₹${order.total}</div></div>`; } }

// My courses
// Global map to store progress bar elements by course ID for live updates
const progressBarsMap = {};

function renderMyCourses() {
  if (document.body.dataset.page !== 'mycourses') return;

  const currentUser = getCurrentUser();
  if (!currentUser) {
    qs('#myCoursesList').innerHTML = '<p>Please log in to view your courses.</p>';
    return;
  }

  // Pull orders for this user only
  const orders = storage('orders') || [];
  const userOrders = orders.filter(o => o.user === currentUser);

  // Flatten all items from orders into a single array
  let purchasedCourses = userOrders.flatMap(o => o.items);

  // Remove duplicates by course id
  purchasedCourses = purchasedCourses.filter(
    (c, index, self) => index === self.findIndex(t => t.id === c.id)
  );

  const list = qs('#myCoursesList');
  list.innerHTML = '';

  if (purchasedCourses.length === 0) {
    list.innerHTML = '<p>You have not purchased any courses yet.</p>';
    return;
  }

  purchasedCourses.forEach(course => {
    const progress = plain(`progress_${course.id}`) || 0;

    const el = document.createElement('article');
    el.className = 'course-card';
    el.innerHTML = `
      <img class="course-thumb" src="${course.thumbnail}" alt="${course.title}">
      <div class="course-content">
        <div class="course-title">${course.title}</div>
        <div class="course-meta">
          <div>${course.instructor}</div>
          <div class="price-badge">Enrolled</div>
        </div>
        <div class="progress-bar">
          <div class="progress" style="width:${progress}%"></div>
        </div>
      </div>
    `;

    // Store reference to progress bar element for live updates
    progressBarsMap[course.id] = el.querySelector('.progress');

    // Open the video preview modal on click
    el.addEventListener('click', () => {
      showCoursePreview(course);
    });

    list.appendChild(el);
  });
}

function getCourseIndexFromOrders(courseId) {
  const currentUser = getCurrentUser();
  const orders = storage('orders') || [];
  const userOrders = orders.filter(o => o.user === currentUser);
  let purchasedCourses = userOrders.flatMap(o => o.items);
  purchasedCourses = purchasedCourses.filter(
    (c, index, self) => index === self.findIndex(t => t.id === c.id)
  );
  return purchasedCourses.findIndex(c => c.id === courseId);
}

function showCoursePreview(course) {
  const modal = document.createElement('div');
  modal.className = 'video-modal';
  modal.innerHTML = `
    <div class="video-content">
      <span class="close-btn">❌</span>
      <h2>${course.title}</h2>
      <p>By ${course.instructor}</p>
      <video src="${course.video}" controls autoplay style="width:100%;border-radius:8px;"></video>
      <div style="margin-top:12px;text-align:right">
        <button onclick="location.href='course-detail-1.html?id=${course.id}'">View Full Details</button>
      </div>
    </div>
  `;
  document.body.appendChild(modal);

  const videoEl = modal.querySelector('video');

  // Update progress bar smoothly while playing
  videoEl.addEventListener('timeupdate', () => {
    let percent = Math.floor((videoEl.currentTime / videoEl.duration) * 100);
    updateCourseProgress(course.id, percent);
  });

  // On video end → set to 100%
  videoEl.addEventListener('ended', () => {
    updateCourseProgress(course.id, 100);
  });

  modal.querySelector('.close-btn').onclick = () => modal.remove();
}

function updateCourseProgress(courseId, percent) {
  // Update enrolled array state
  let enrolled = getEnrolled();
  enrolled = enrolled.map(c => {
    if (c.id === courseId || c === courseId) {
      return { ...c, progress: percent };
    }
    return c;
  });
  setEnrolled(enrolled);

  // Save progress in localStorage
  localStorage.setItem(`progress_${courseId}`, percent);

  // Update progress bar width live via stored reference
  const progressBar = progressBarsMap[courseId];
  if (progressBar) {
    progressBar.style.width = percent + '%';
  }
}

function getCourseIndex(courseId) {
  const enrolled = getEnrolled();
  return enrolled.findIndex(c => c.id === courseId || c === courseId);
}

// CSS for smooth animation
const style = document.createElement('style');
style.textContent = `
.progress-bar {
  background: #e4e4e4;
  height: 8px;
  border-radius: 4px;
  overflow: hidden;
}
.progress {
  height: 8px;
  background: linear-gradient(to right, #4cafef, #2a88e6);
  width: 0;
  transition: width 0.4s ease-in-out; /* ✅ Smooth animation */
}
.video-modal {
  position: fixed; top: 0; left: 0; width: 100%; height: 100%;
  background: rgba(0,0,0,0.7); display: flex; justify-content: center; align-items: center;
  z-index: 9999;
}
.video-content {
  background: #fff; padding: 20px; border-radius: 10px; width: 80%; max-width: 800px; position: relative;
}
.close-btn {
  position: absolute; top: 10px; right: 15px; font-size: 1.5rem; cursor: pointer;
}
`;
document.head.appendChild(style);




// Auth (mock)
function initAuth() {
  if (document.body.dataset.page !== 'auth') return;
  const loginForm = qs('#loginForm');
  const regForm = qs('#registerForm');

  if (loginForm) {
    loginForm.addEventListener('submit', function (e) {
      e.preventDefault();
      const em = this.email.value; const pw = this.password.value; const users = getUsers() || [];
      const found = (users || []).find(u => u.email === em && u.password === pw);
      if (found) { setCurrentUser(found.name || em); alert('Logged in'); location.href = 'my-courses.html'; }
      else { alert('Invalid credentials'); }
    });
  }
  if (regForm) {
    regForm.addEventListener('submit', function (e) {
      e.preventDefault();
      const name = this.name.value; const em = this.email.value; const pw = this.password.value;
      const users = getUsers() || [];
      if (users.find(u => u.email === em)) return alert('User exists');
      users.push({ name, email: em, password: pw }); setUsers(users);
      setCurrentUser(name); alert('Account created'); location.href = 'my-courses.html';
    });
  }
}

// Init
document.addEventListener('DOMContentLoaded', () => {
  applyTheme();
  updateCartCount();
  updateAuthLink();

  // Fetch courses from JSON file
  fetch('courses.json')
    .then(res => res.json())
    .then(data => {
      courses = data;
      if (document.body.dataset.page === 'home') {
        displayCourses(courses);
        qs('#searchInput')?.addEventListener('input', () => {
          const k = qs('#searchInput').value.toLowerCase();
          const cat = qs('#categoryFilter').value;
          const level = qs('#levelFilter').value;
          const price = qs('#priceFilter').value;
          const filtered = courses.filter(c =>
            c.title.toLowerCase().includes(k) &&
            (cat === '' || c.category === cat) &&
            (level === '' || c.level === level) &&
            (price === '' || (price === 'Free' ? c.price === 0 : c.price > 0))
          );
          displayCourses(filtered);
        });
        qsa('#categoryFilter,#levelFilter,#priceFilter').forEach(el => el?.addEventListener('change', () => qs('#searchInput')?.dispatchEvent(new Event('input'))));
      }
      renderDetail();
    });

  renderCheckout();
  renderSuccess();
  renderMyCourses();
  initAuth();
  qsa('#darkToggle').forEach(bt => bt?.addEventListener('click', toggleDarkMode));
});
