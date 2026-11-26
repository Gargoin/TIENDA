import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import StyledSelect from "../components/StyledSelect";
import { useAuth } from "../hooks/useAuth";
import { updateContactDetails } from "../services/authService";
import { confirmGuestRequest, confirmRequest, getGuestRequestQuote, getRequestQuote } from "../services/requestService";
import { clearCart, getCart } from "../services/cartService";

const streetTypes = ["Calle", "Avenida", "Plaza", "Paseo", "Camino", "Otro"];
const hasAddress = (user) => ["tipoVia", "nombreVia", "numero", "ciudad", "provincia", "pais"].every((field) => user?.direccionEnvio?.[field]?.trim());
const price = (value) => Number(value || 0).toFixed(2).replace(".", ",");

function OrderPage() {
  const { user, updateUser } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState(() => ({ name: user?.name || "", email: user?.email || "", tipoVia: user?.direccionEnvio?.tipoVia || "Calle", nombreVia: user?.direccionEnvio?.nombreVia || "", numero: user?.direccionEnvio?.numero || "", ciudad: user?.direccionEnvio?.ciudad || "", provincia: user?.direccionEnvio?.provincia || "", pais: user?.direccionEnvio?.pais || "España" }));
  const [quote, setQuote] = useState(null);
  const [loading, setLoading] = useState(hasAddress(user));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [completed, setCompleted] = useState(false);
  const [guestRecipient, setGuestRecipient] = useState(null);
  const loadQuote = async () => { try { setLoading(true); setError(""); if (user) setQuote(await getRequestQuote()); else { const cart = await getCart(); setQuote(await getGuestRequestQuote({ recipient: guestRecipient, items: cart.items })); } } catch (e) { setError(e.message); } finally { setLoading(false); } };
  useEffect(() => { if ((user && hasAddress(user)) || guestRecipient) loadQuote(); }, [user, guestRecipient]);
  const change = (event) => setForm((current) => ({ ...current, [event.target.name]: event.target.value }));
  const saveContact = async (event) => {
    event.preventDefault();
    const direccionEnvio = { tipoVia: form.tipoVia, nombreVia: form.nombreVia.trim(), numero: form.numero.trim(), ciudad: form.ciudad.trim(), provincia: form.provincia.trim(), pais: form.pais.trim() };
    if (!form.name.trim() || !form.email.trim() || !Object.values(direccionEnvio).every(Boolean)) return setError("Completa todos los datos de contacto y envío.");
    try { setSaving(true); setError(""); if (user) { const data = await updateContactDetails({ name: form.name.trim(), email: form.email.trim(), direccionEnvio }); updateUser(data.user); } else setGuestRecipient({ name: form.name.trim(), email: form.email.trim(), direccionEnvio }); } catch (e) { setError(e.message); } finally { setSaving(false); }
  };
  const submit = async () => { try { setSaving(true); setError(""); if (user) await confirmRequest(); else { const cart = await getCart(); await confirmGuestRequest({ recipient: guestRecipient, items: cart.items }); await clearCart(); } setCompleted(true); } catch (e) { setError(e.message); } finally { setSaving(false); } };
  if (completed) return <main><section className="detalle-producto"><div className="container-detalle container"><div className="mensaje-no-econtrado"><h1>Tu petición ha sido realizada</h1><p>En un plazo de 24/48 h recibirás un correo de respuesta.</p><button className="button" onClick={() => navigate("/")}>Volver al catálogo</button></div></div></section></main>;
  if ((!user && !guestRecipient) || (user && !hasAddress(user))) return <main><section className="auth-section"><div className="container"><form className="product-form container" onSubmit={saveContact}><h1>Datos de contacto</h1><div className="form-group-login"><label htmlFor="name">Nombre: </label><input className="search-input" id="name" name="name" onChange={change} value={form.name}/></div><div className="form-group-login"><label htmlFor="email">Correo: </label><input className="search-input" id="email" name="email" onChange={change} type="email" value={form.email}/></div><section className="shipping-address-fields"><h2>Datos de envío</h2><div className="register-form-row"><div className="form-group-login"><label htmlFor="tipoVia">Tipo de vía: </label><StyledSelect id="tipoVia" onChange={(tipoVia) => setForm((current) => ({ ...current, tipoVia }))} options={streetTypes.map((value) => ({ value, label: value }))} value={form.tipoVia}/></div><div className="form-group-login"><label htmlFor="nombreVia">Nombre de la vía: </label><input className="search-input" id="nombreVia" name="nombreVia" onChange={change} value={form.nombreVia}/></div></div><div className="register-form-row"><div className="form-group-login"><label htmlFor="numero">Nº: </label><input className="search-input" id="numero" name="numero" onChange={change} value={form.numero}/></div><div className="form-group-login"><label htmlFor="ciudad">Ciudad: </label><input className="search-input" id="ciudad" name="ciudad" onChange={change} value={form.ciudad}/></div></div><div className="register-form-row"><div className="form-group-login"><label htmlFor="provincia">Provincia: </label><input className="search-input" id="provincia" name="provincia" onChange={change} value={form.provincia}/></div><div className="form-group-login"><label htmlFor="pais">País: </label><input className="search-input" id="pais" name="pais" onChange={change} value={form.pais}/></div></div></section>{error && <div className="mensaje-alerta"><p>{error}</p></div>}<button className="button-success" disabled={saving} type="submit">{saving ? "Guardando..." : "Continuar el pedido"}</button></form></div></section></main>;
  if (error) return <div className="container"><p className="mensaje-error">{error}</p><button className="button" onClick={() => navigate("/cart")}>Volver a encargos</button></div>;
  if (loading || !quote) return <div className="container"><p className="cargando">Calculando el envío...</p></div>;
  return <main><section className="carrito"><div className="container orden"><h1>Resumen del encargo</h1><div className="orden-borde"><div className="orden-pedido">{quote.items.map((item) => <div className="pedido-item" key={`${item.producto}-${item.variante}`}><div className="carrito-info"><h3>{item.nombre}</h3>{item.variante && <p>{item.variante}</p>}<p>Cantidad: <strong>{item.cantidad}</strong></p><p>Precio: <strong>{price(item.precioLinea)} €</strong></p></div></div>)}</div><div className="pedido-total"><p>Productos: <strong>{price(quote.subtotal)} €</strong></p><p>{quote.envio.metodo}: <strong>{price(quote.envio.importe)} €</strong></p><h4>Total estimado:<strong className="total-verde"> {price(quote.total)} €</strong></h4></div></div><div className="texto-orden"><h2>Dirección de envío</h2><p>{quote.destinatario.nombre}<br/>{quote.destinatario.direccionEnvio.tipoVia} {quote.destinatario.direccionEnvio.nombreVia}, {quote.destinatario.direccionEnvio.numero}<br/>{quote.destinatario.direccionEnvio.ciudad}, {quote.destinatario.direccionEnvio.provincia}<br/>{quote.destinatario.direccionEnvio.pais}</p><p>El importe y el envío se revisarán antes de solicitar el pago.</p></div><div className="botonera"><button className="button" onClick={() => navigate("/cart")}>Volver</button><button className="button-success" disabled={saving} onClick={submit}>{saving ? "Confirmando..." : "Confirmar solicitud"}</button></div></div></section></main>;
}

export default OrderPage;
