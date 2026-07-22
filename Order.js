const mongoose = require('mongoose');

const orderSchema = new mongoose.Schema({
  table: { type: String, required: true },
  items: [{ type: String, required: true }],
  status: { 
    type: String, 
    enum: ['En Preparación', 'Listo para Servir'], 
    default: 'En Preparación' 
  },
  waiterUsername: { type: String, required: true },
  createdAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model('Order', orderSchema);