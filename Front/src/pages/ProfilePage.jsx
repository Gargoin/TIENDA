import { useState } from "react";
import StyledSelect from "../components/StyledSelect";
import { useAuth } from "../hooks/useAuth";
import { updateContactDetails } from "../services/authService";

const STREET_TYPES = ["Calle", "Avenida", "Plaza", "Paseo", "Camino", "Otro"];

const userToForm = (user) => ({
  name: user?.name || "",
  email: user?.email || "",
  tipoVia: user?.direccionEnvio?.tipoVia || "Calle",
  nombreVia: user?.direccionEnvio?.nombreVia || "",
  numero: user?.direccionEnvio?.numero || "",
  ciudad: user?.direccionEnvio?.ciudad || "",
  provincia: user?.direccionEnvio?.provincia || "",
  pais: user?.direccionEnvio?.pais || "España",
});

function ProfilePage() {
  const { user, updateUser } = useAuth();
  const [form, setForm] = useState(() => userToForm(user));
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [saving, setSaving] = useState(false);

  const change = (event) => setForm((current) => ({ ...current, [event.target.name]: event.target.value }));

  const submit = async (event) => {
    event.preventDefault();
    setError("");
    setMessage("");
    setSaving(true);
    try {
      const { name, email, tipoVia, nombreVia, numero, ciudad, provincia, pais } = form;
      const data = await updateContactDetails({
        name,
        email,
        direccionEnvio: { tipoVia, nombreVia, numero, ciudad, provincia, pais },
      });
      updateUser(data.user);
      setForm(userToForm(data.user));
      setMessage("Tus datos se han actualizado correctamente.");
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  return <main>
    <section className="auth-section">
      <form className="product-form container" onSubmit={submit}>
        <h1>Mi información</h1>
        <div className="form-group-login">
          <label htmlFor="name">Nombre: </label>
          <input className="search-input" id="name" name="name" onChange={change} required type="text" value={form.name} />
        </div>
        <div className="form-group-login">
          <label htmlFor="email">Correo: </label>
          <input className="search-input" id="email" name="email" onChange={change} required type="email" value={form.email} />
        </div>
        <section className="shipping-address-fields" aria-labelledby="profile-shipping-title">
          <h2 id="profile-shipping-title">Datos de envío</h2>
          <div className="register-form-row">
            <div className="form-group-login"><label htmlFor="tipoVia">Tipo de vía: </label><StyledSelect id="tipoVia" name="tipoVia" onChange={(value) => setForm((current) => ({ ...current, tipoVia: value }))} options={STREET_TYPES.map((value) => ({ value, label: value }))} value={form.tipoVia} /></div>
            <div className="form-group-login"><label htmlFor="nombreVia">Nombre de la vía: </label><input className="search-input" id="nombreVia" name="nombreVia" onChange={change} required type="text" value={form.nombreVia} /></div>
          </div>
          <div className="register-form-row">
            <div className="form-group-login"><label htmlFor="numero">Nº: </label><input className="search-input" id="numero" name="numero" onChange={change} required type="text" value={form.numero} /></div>
            <div className="form-group-login"><label htmlFor="ciudad">Ciudad: </label><input className="search-input" id="ciudad" name="ciudad" onChange={change} required type="text" value={form.ciudad} /></div>
          </div>
          <div className="register-form-row">
            <div className="form-group-login"><label htmlFor="provincia">Provincia: </label><input className="search-input" id="provincia" name="provincia" onChange={change} required type="text" value={form.provincia} /></div>
            <div className="form-group-login"><label htmlFor="pais">País: </label><input className="search-input" id="pais" name="pais" onChange={change} required type="text" value={form.pais} /></div>
          </div>
        </section>
        {error && <div className="mensaje-alerta"><p>{error}</p></div>}
        {message && <div className="mensaje-exito"><p>{message}</p></div>}
        <button className="button-success" disabled={saving} type="submit">{saving ? "Guardando..." : "Guardar cambios"}</button>
      </form>
    </section>
  </main>;
}

export default ProfilePage;
