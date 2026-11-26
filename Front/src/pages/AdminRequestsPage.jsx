import { useEffect, useState } from "react";
import { getAdminRequests } from "../services/requestService";

const money = (amount, currency = "EUR") => new Intl.NumberFormat("es-ES", { style: "currency", currency }).format(amount || 0);
const formatDate = (value) => new Intl.DateTimeFormat("es-ES", { dateStyle: "medium", timeStyle: "short" }).format(new Date(value));

function AdminRequestsPage() {
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    getAdminRequests()
      .then(setRequests)
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <main className="container admin-requests"><h1>Gestión de encargos</h1><p>Cargando encargos...</p></main>;
  if (error) return <main className="container admin-requests"><h1>Gestión de encargos</h1><p className="error-message">{error}</p></main>;

  return <main className="container admin-requests">
    <h1>Gestión de encargos</h1>
    <p>Solicitudes recibidas pendientes de gestionar manualmente.</p>
    {!requests.length ? <p>Aún no hay encargos.</p> : <div className="admin-request-list">
      {requests.map((request) => <article className="admin-request" key={request._id}>
        <div className="admin-request-heading">
          <div><h2>Encargo #{request._id.slice(-6).toUpperCase()}</h2><p>{formatDate(request.createdAt)}</p></div>
          <span className="request-status">Solicitud recibida</span>
        </div>
        <p><strong>Contacto:</strong> {request.destinatario?.nombre} · {request.destinatario?.email}</p>
        <p><strong>Envío:</strong> {request.destinatario?.direccionEnvio?.tipoVia} {request.destinatario?.direccionEnvio?.nombreVia}, {request.destinatario?.direccionEnvio?.numero} · {request.destinatario?.direccionEnvio?.ciudad}, {request.destinatario?.direccionEnvio?.provincia} · {request.destinatario?.direccionEnvio?.pais}</p>
        <ul>{request.items.map((item, index) => <li key={`${item.nombre}-${index}`}>{item.cantidad} × {item.nombre}{item.variante ? ` (${item.variante})` : ""} — {money(item.precioLinea, request.envio?.moneda)}</li>)}</ul>
        <div className="admin-request-total"><span>Productos: {money(request.subtotal, request.envio?.moneda)}</span><span>Envío: {money(request.envio?.importe, request.envio?.moneda)}</span><strong>Total: {money(request.total, request.envio?.moneda)}</strong></div>
        <button className="button-success" type="button" disabled title="La integración con Printful se habilitará cuando esté lista">Enviar a Printful (próximamente)</button>
      </article>)}
    </div>}
  </main>;
}

export default AdminRequestsPage;
