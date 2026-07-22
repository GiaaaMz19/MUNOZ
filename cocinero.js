// 1. Validar sesión y rol de Cocinero
const rawUser = localStorage.getItem('user');
const user = rawUser ? JSON.parse(rawUser) : null;

if (!user || user.role !== 'cocinero') {
  alert('Acceso no autorizado. Debe iniciar sesión como cocinero.');
  window.location.href = 'index.html';
} else {
  document.getElementById('userSpan').innerText = user.username;
}

// 2. Conexión WebSocket (Socket.IO)
const socket = io();

socket.emit('join_room', { role: user.role, username: user.username });
socket.emit('get_initial_orders');

// 3. Renderizar los pedidos entrantes para la cocina
function renderKitchenOrders(orders) {
  const container = document.getElementById('kitchenOrders');
  const countSpan = document.getElementById('orderCount');

  if (countSpan) countSpan.innerText = `${orders ? orders.length : 0} pedidos en cola`;

  if (!orders || orders.length === 0) {
    container.innerHTML = `
      <div style="grid-column: 1/-1; text-align: center; padding: 4rem; color: var(--text-dim);">
        ✨ Todo al día. Sin pedidos pendientes en cocina.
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
          <p style="font-size: 0.8rem; color: var(--text-muted); margin-bottom: 0.75rem;">
            Mozo: <strong style="color: var(--text-main);">${o.waiterUsername}</strong>
          </p>
          <ul class="order-items-list">
            ${o.items.map(item => `<li>${item}</li>`).join('')}
          </ul>
        </div>
        <div style="margin-top: 1rem;">
          ${isPrep ? 
            `<button class="btn-primary btn-success" onclick="cambiarEstado('${o._id}', 'Listo para Servir')">
              ✓ Marcar Listo para Servir
             </button>` : 
            `<div style="text-align: center; color: var(--accent-emerald); font-weight: 700; font-size: 0.875rem; padding: 0.5rem; background: rgba(16,185,129,0.1); border-radius: var(--radius-sm);">
              ✓ Pedido Completado
             </div>`}
        </div>
      </div>
    `;
  }).join('');
}

// 4. Emitir el cambio de estado por WebSocket
function cambiarEstado(orderId, newStatus) {
  socket.emit('update_order_status', { orderId, newStatus });
}

// 5. Escuchar actualizaciones en tiempo real
socket.on('initial_orders', renderKitchenOrders);
socket.on('order_added', () => socket.emit('get_initial_orders'));
socket.on('order_updated', () => socket.emit('get_initial_orders'));