// 1. Validar sesión y rol de Mozo
const rawUser = localStorage.getItem('user');
const user = rawUser ? JSON.parse(rawUser) : null;

if (!user || user.role !== 'mozo') {
  alert('Acceso no autorizado. Debe iniciar sesión como mozo.');
  window.location.href = 'index.html';
} else {
  document.getElementById('userSpan').innerText = user.username;
}

// 2. Conexión WebSocket (Socket.IO)
const socket = io();

// Unirse a las salas del socket
socket.emit('join_room', { role: user.role, username: user.username });
socket.emit('get_initial_orders');

// 3. Renderizar la lista de pedidos del mozo
function renderOrders(orders) {
  const container = document.getElementById('ordersList');
  
  if (!orders || orders.length === 0) {
    container.innerHTML = `
      <div style="grid-column: 1/-1; text-align: center; padding: 3rem; color: var(--text-dim);">
        No hay comandas activas en este momento.
      </div>`;
    return;
  }

  container.innerHTML = orders.map(o => {
    const isPrep = o.status === 'En Preparación';
    return `
      <div class="order-card ${isPrep ? 'prep' : 'ready'}">
        <div>
          <div class="order-header">
            <span class="table-badge">${o.table}</span>
            <span class="pill-badge ${isPrep ? 'prep' : 'ready'}">${o.status}</span>
          </div>
          <ul class="order-items-list">
            ${o.items.map(item => `<li>${item}</li>`).join('')}
          </ul>
        </div>
        <div class="order-footer">
          <span>Atendido por ti</span>
          <span>${new Date(o.createdAt || Date.now()).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}</span>
        </div>
      </div>
    `;
  }).join('');
}

// Toast Notificación Flotante
socket.on('notify_waiter', (data) => {
  const notifDiv = document.getElementById('notification');
  const notifText = document.getElementById('notifText');
  
  notifText.innerText = data.message;
  notifDiv.style.display = 'flex';
  
  setTimeout(() => { 
    notifDiv.style.display = 'none'; 
  }, 5000);
});
// 4. Función para crear un pedido desde el formulario
function crearPedido() {
  const table = document.getElementById('tableSelect').value;
  const checkboxes = document.querySelectorAll('input[type=checkbox]:checked');
  const items = Array.from(checkboxes).map(c => c.value);

  if (items.length === 0) {
    alert('Selecciona al menos un plato');
    return;
  }

  socket.emit('new_order', {
    table,
    items,
    waiterUsername: user.username
  });

  // Limpiar selección
  checkboxes.forEach(c => c.checked = false);
}

// 5. Escuchar eventos de WebSockets
socket.on('initial_orders', renderOrders);
socket.on('order_added', () => socket.emit('get_initial_orders'));
socket.on('order_updated', () => socket.emit('get_initial_orders'));

// 6. Notificación flotante exclusiva para el mozo
socket.on('notify_waiter', (data) => {
  const notifDiv = document.getElementById('notification');
  notifDiv.innerText = data.message;
  notifDiv.style.display = 'block';
  setTimeout(() => { 
    notifDiv.style.display = 'none'; 
  }, 5000);
});