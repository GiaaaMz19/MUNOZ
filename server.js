require('dotenv').config();
const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const mongoose = require('mongoose');
const path = require('path');

const User = require('./models/User');
const Order = require('./models/Order');

const app = express();
const server = http.createServer(app);
const io = new Server(server);

app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// Conexión a MongoDB
mongoose.connect(process.env.MONGO_URI)
  .then(() => console.log('MongoDB Conectado'))
  .catch(err => console.error('Error DB:', err));

// Endpoint sencillo de autenticación
app.post('/api/login', async (req, res) => {
  const { username, password } = req.body;
  
  // Para fines demostrativos busca directo; si no existe, crea el usuario automáticamente
  let user = await User.findOne({ username });
  if (!user) {
    const role = username.toLowerCase().includes('cocina') ? 'cocinero' : 'mozo';
    user = await User.create({ username, password, role });
  }

  if (user.password !== password) {
    return res.status(401).json({ error: 'Credenciales inválidas' });
  }

  res.json({ username: user.username, role: user.role });
});

// Eventos de WebSockets (Socket.IO)
io.on('connection', (socket) => {
  console.log('Cliente conectado:', socket.id);

  // Unirse a salas específicas según rol o nombre
  socket.on('join_room', ({ role, username }) => {
    socket.join(role); // Unirse a la sala 'mozo' o 'cocinero'
    socket.join(username); // Sala personal para notificaciones individuales
  });

  // Cargar pedidos iniciales al conectarse
  socket.on('get_initial_orders', async () => {
    const orders = await Order.find().sort({ createdAt: -1 });
    socket.emit('initial_orders', orders);
  });

  // Evento 1: Mozo crea un pedido
  socket.on('new_order', async (data) => {
    try {
      const newOrder = await Order.create({
        table: data.table,
        items: data.items,
        waiterUsername: data.waiterUsername
      });

      // 1. Enviar el nuevo pedido A LA COCINA en tiempo real
      io.to('cocinero').emit('order_added', newOrder);

      // 2. Confirmar al mozo que emitió la orden
      socket.emit('order_created_confirm', newOrder);
    } catch (err) {
      console.error(err);
    }
  });

  // Evento 2: Cocinero cambia el estado a 'Listo para Servir'
  socket.on('update_order_status', async ({ orderId, newStatus }) => {
    try {
      const order = await Order.findByIdAndUpdate(
        orderId, 
        { status: newStatus }, 
        { new: true }
      );

      // 1. Actualizar la vista de la cocina
      io.to('cocinero').emit('order_updated', order);

      // 2. Notificar en tiempo real al MOZO específico que tomó la orden
      io.to(order.waiterUsername).emit('notify_waiter', {
        message: `¡El pedido para la ${order.table} está ${order.status}!`,
        order
      });

      // 3. Notificar a todos los mozos para sincronización general
      io.to('mozo').emit('order_updated', order);
    } catch (err) {
      console.error(err);
    }
  });

  socket.on('disconnect', () => {
    console.log('Cliente desconectado:', socket.id);
  });
});

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => console.log(`Servidor corriendo en puerto ${PORT}`));