import mongoose from "mongoose";

const requestSchema = new mongoose.Schema({
  usuario: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
  estado: { type: String, default: "solicitud_recibida" },
  destinatario: {
    nombre: String,
    email: String,
    direccionEnvio: mongoose.Schema.Types.Mixed,
  },
  items: [{
    producto: { type: mongoose.Schema.Types.ObjectId, ref: "Product" },
    nombre: String,
    variante: String,
    cantidad: Number,
    precioUnitario: Number,
    precioLinea: Number,
  }],
  subtotal: Number,
  envio: { importe: Number, moneda: String, metodo: String },
  total: Number,
}, { timestamps: true });

export default mongoose.model("Request", requestSchema);
