import Cart from "../models/Cart.js";
import Request from "../models/Request.js";
import User from "../models/User.js";
import { createPrintfulClient } from "../services/printful.service.js";

const countryCodes = { españa: "ES", espana: "ES", spain: "ES", portugal: "PT", france: "FR", francia: "FR", germany: "DE", alemania: "DE", italy: "IT", italia: "IT" };
const getCountryCode = (country) => {
  const value = String(country || "").trim();
  return /^[A-Za-z]{2}$/.test(value) ? value.toUpperCase() : countryCodes[value.toLowerCase()] || "ES";
};

const buildQuote = async (userId) => {
  const [user, cart] = await Promise.all([
    User.findById(userId),
    Cart.findOne({ usuario: userId }).populate("items.producto"),
  ]);
  if (!user?.direccionEnvio) throw new Error("Completa los datos de envío antes de continuar.");
  if (!cart?.items?.length) throw new Error("No hay productos en tus encargos.");

  const client = createPrintfulClient();
  const printfulItems = await Promise.all(cart.items.map(async (item) => {
    if (!item.printfulProductId || !item.printfulVariantId) throw new Error("Este producto no tiene una variante de Printful válida.");
    const syncProduct = await client.getProduct(item.printfulProductId);
    const variant = syncProduct.result.sync_variants?.find((entry) => entry.id === item.printfulVariantId);
    if (!variant?.variant_id) throw new Error("No se encontró la variante de Printful del producto.");
    return { variant_id: variant.variant_id, quantity: item.cantidad };
  }));

  const address = user.direccionEnvio;
  const rates = await client.getShippingRates({
    recipient: {
      name: user.name,
      address1: `${address.tipoVia} ${address.nombreVia}, ${address.numero}`,
      city: address.ciudad,
      state_name: address.provincia,
      country_code: getCountryCode(address.pais),
      country_name: address.pais,
    },
    items: printfulItems,
  });
  const shipping = rates.result?.find((rate) => rate.id === "STANDARD" || rate.rate === "STANDARD") || rates.result?.[0];
  if (!shipping) throw new Error("Printful no ha podido calcular el envío para esta dirección.");

  const items = cart.items.map((item) => {
    const price = Number(item.precioUnitario ?? item.producto.precio);
    return { producto: item.producto._id, nombre: item.producto.nombre, variante: item.printfulVariantName || item.talla || "", cantidad: item.cantidad, precioUnitario: price, precioLinea: price * item.cantidad };
  });
  const subtotal = items.reduce((total, item) => total + item.precioLinea, 0);
  const shippingAmount = Number(shipping.rate);
  return { user, cart, items, subtotal, envio: { importe: shippingAmount, moneda: shipping.currency || "EUR", metodo: shipping.name || shipping.shipping || "Envío estándar" }, total: subtotal + shippingAmount };
};

export const getRequestQuote = async (req, res) => {
  try {
    const quote = await buildQuote(req.user.userId);
    res.json({ items: quote.items, subtotal: quote.subtotal, envio: quote.envio, total: quote.total, destinatario: { nombre: quote.user.name, email: quote.user.email, direccionEnvio: quote.user.direccionEnvio } });
  } catch (error) {
    res.status(422).json({ message: error.message || "No se pudo preparar el encargo." });
  }
};

export const createRequest = async (req, res) => {
  try {
    const quote = await buildQuote(req.user.userId);
    const request = await Request.create({ usuario: quote.user._id, destinatario: { nombre: quote.user.name, email: quote.user.email, direccionEnvio: quote.user.direccionEnvio }, items: quote.items, subtotal: quote.subtotal, envio: quote.envio, total: quote.total });
    quote.cart.items = [];
    await quote.cart.save();
    res.status(201).json({ id: request._id });
  } catch (error) {
    res.status(422).json({ message: error.message || "No se pudo confirmar el encargo." });
  }
};

export const getRequests = async (_req, res) => {
  try {
    const requests = await Request.find()
      .sort({ createdAt: -1 })
      .populate("usuario", "name email")
      .lean();
    res.json(requests);
  } catch (_error) {
    res.status(500).json({ message: "No se pudieron cargar los encargos." });
  }
};

const buildGuestQuote = async ({ recipient, items }) => {
  if (!recipient?.name || !recipient?.email || !recipient?.direccionEnvio || !Array.isArray(items) || !items.length) throw new Error("Completa los datos de contacto y añade al menos un producto.");
  const address = recipient.direccionEnvio;
  const client = createPrintfulClient();
  const rates = await client.getShippingRates({ recipient: { name: recipient.name, address1: `${address.tipoVia} ${address.nombreVia}, ${address.numero}`, city: address.ciudad, state_name: address.provincia, country_code: getCountryCode(address.pais), country_name: address.pais }, items: items.map((item) => ({ variant_id: item.printfulCatalogVariantId, quantity: item.cantidad })) });
  const shipping = rates.result?.find((rate) => rate.id === "STANDARD") || rates.result?.[0];
  if (!shipping) throw new Error("Printful no ha podido calcular el envío para esta dirección.");
  const quoteItems = items.map((item) => ({ nombre: item.producto.nombre, variante: item.printfulVariantName || item.talla || "", cantidad: item.cantidad, precioUnitario: Number(item.precioUnitario), precioLinea: Number(item.precioUnitario) * item.cantidad }));
  const subtotal = quoteItems.reduce((total, item) => total + item.precioLinea, 0);
  return { items: quoteItems, subtotal, envio: { importe: Number(shipping.rate), moneda: shipping.currency || "EUR", metodo: shipping.name || "Envío estándar" }, total: subtotal + Number(shipping.rate), destinatario: recipient };
};

export const getGuestRequestQuote = async (req, res) => { try { res.json(await buildGuestQuote(req.body)); } catch (error) { res.status(422).json({ message: error.message }); } };
export const createGuestRequest = async (req, res) => { try { const quote = await buildGuestQuote(req.body); const request = await Request.create({ destinatario: quote.destinatario, items: quote.items, subtotal: quote.subtotal, envio: quote.envio, total: quote.total }); res.status(201).json({ id: request._id }); } catch (error) { res.status(422).json({ message: error.message }); } };
