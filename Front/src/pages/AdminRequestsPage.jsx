import { useEffect, useState } from "react";
import { deleteAdminRequest, getAdminRequests } from "../services/requestService";

const money = (amount, currency = "EUR") => new Intl.NumberFormat("es-ES", { style: "currency", currency }).format(amount || 0);
const formatDate = (value) => new Intl.DateTimeFormat("es-ES", { dateStyle: "medium", timeStyle: "short" }).format(new Date(value));
const formatShippingAddress = (address = {}) => {
  const address1 = address.address1 || [address.tipoVia, address.nombreVia, address.numero].filter(Boolean).join(" ");
  const address2 = address.address2 || [address.piso && `Piso ${address.piso}`, address.puerta && `Puerta ${address.puerta}`].filter(Boolean).join(", ");
  const locality = [address.zip || address.codigoPostal, address.city || address.ciudad].filter(Boolean).join(" ");
  const region = address.state_name || address.provincia;
  const country = address.country_code || address.pais;
  return [[address1, address2].filter(Boolean).join(", "), [locality, region].filter(Boolean).join(", "), country].filter(Boolean).join(" · ") || "Dirección no disponible";
};
const formatVariant = (item) => {
  if (!item.variante) return "";
  const size = item.variante.startsWith(`${item.nombre} / `)
    ? item.variante.slice(`${item.nombre} / `.length)
    : item.variante;
  return ` talla ${size}`;
};

function AdminRequestsPage() {
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [requestToDelete, setRequestToDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    getAdminRequests()
      .then(setRequests)
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  const deleteRequest = async () => {
    try {
      setDeleting(true);
      await deleteAdminRequest(requestToDelete._id);
      setRequests((current) => current.filter((request) => request._id !== requestToDelete._id));
      setRequestToDelete(null);
    } catch (err) {
      setError(err.message);
    } finally {
      setDeleting(false);
    }
  };

  if (loading) return <main className="container admin-requests"><h1>Gestión de encargos</h1><p>Cargando encargos...</p></main>;
  if (error) return <main className="container admin-requests"><h1>Gestión de encargos</h1><p className="error-message">{error}</p></main>;

  return <main className="container admin-requests">
    <h1>Gestión de encargos</h1>
    {!requests.length ? <p>Aún no hay encargos.</p> : <div className="admin-request-list">
      {requests.map((request) => <article className="admin-request" key={request._id}>
        <div className="admin-request-heading">
          <div><h2>Encargo #{request._id.slice(-6).toUpperCase()}</h2><p>{formatDate(request.createdAt)}</p></div>
          <span className="request-status">Solicitud recibida</span>
        </div>
        <div className="admin-request-contact"><p><strong>Datos:</strong></p><p className="admin-contact-detail"><strong>Nombre:</strong> {request.destinatario?.nombre || request.destinatario?.name || request.usuario?.name || "No disponible"}</p><p className="admin-contact-detail"><strong>Correo:</strong> {request.destinatario?.email || request.usuario?.email || "No disponible"}</p><p className="admin-contact-detail"><strong>Dirección:</strong> {formatShippingAddress(request.destinatario?.direccionEnvio)}</p></div>
        <p className="admin-request-order-title"><strong>Pedido:</strong></p>
        <ul>{request.items.map((item, index) => <li key={`${item.nombre}-${index}`}>{item.cantidad} × {item.nombre}{formatVariant(item)} — {money(item.precioLinea, request.envio?.moneda)}</li>)}</ul>
        <div className="admin-request-total"><span>Productos: {money(request.subtotal, request.envio?.moneda)}</span><span>Envío: {money(request.envio?.importe, request.envio?.moneda)}</span><strong>Total: {money(request.total, request.envio?.moneda)}</strong></div>
        <div className="admin-request-actions"><button className="button-success" type="button" disabled title="La integración con Printful se habilitará cuando esté lista">Enviar a Printful (próximamente)</button><button className="button logout" onClick={() => setRequestToDelete(request)} type="button">Eliminar encargo</button></div>
      </article>)}
    </div>}
    {requestToDelete && <div className="modal-overlay" onClick={() => setRequestToDelete(null)}><div className="modal" onClick={(event) => event.stopPropagation()}><h2>Eliminar encargo</h2><p>¿Seguro que quieres eliminar este encargo?</p><div className="modal-actions"><button className="button-modal secondary" onClick={() => setRequestToDelete(null)} type="button">Cancelar</button><button className="button logout" disabled={deleting} onClick={deleteRequest} type="button">{deleting ? "Eliminando..." : "Eliminar encargo"}</button></div></div></div>}
  </main>;
}

export default AdminRequestsPage;
