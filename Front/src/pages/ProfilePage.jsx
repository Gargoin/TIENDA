import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import StyledSelect from "../components/StyledSelect";
import { useAuth } from "../hooks/useAuth";
import { changePassword, deleteAccount, updateContactDetails } from "../services/authService";

const userToForm = (user) => ({
  name: user?.name || "",
  email: user?.email || "",
  address1: user?.direccionEnvio?.address1 || [user?.direccionEnvio?.tipoVia, user?.direccionEnvio?.nombreVia, user?.direccionEnvio?.numero].filter(Boolean).join(" "),
  address2: user?.direccionEnvio?.address2 || [user?.direccionEnvio?.piso && `Piso ${user.direccionEnvio.piso}`, user?.direccionEnvio?.puerta && `Puerta ${user.direccionEnvio.puerta}`].filter(Boolean).join(", "),
  city: user?.direccionEnvio?.city || user?.direccionEnvio?.ciudad || "",
  state_code: user?.direccionEnvio?.state_code || "",
  state_name: user?.direccionEnvio?.state_name || user?.direccionEnvio?.provincia || "",
  country_code: user?.direccionEnvio?.country_code || (user?.direccionEnvio?.pais === "España" ? "ES" : ""),
  zip: user?.direccionEnvio?.zip || user?.direccionEnvio?.codigoPostal || "",
  phone: user?.direccionEnvio?.phone || "",
});

function ProfilePage() {
  const { user, updateUser, logout } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState(() => userToForm(user));
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [saving, setSaving] = useState(false);
  const [passwordForm, setPasswordForm] = useState({ currentPassword: "", newPassword: "", confirmPassword: "" });
  const [passwordError, setPasswordError] = useState("");
  const [passwordMessage, setPasswordMessage] = useState("");
  const [changingPassword, setChangingPassword] = useState(false);
  const [deletePassword, setDeletePassword] = useState("");
  const [deleteError, setDeleteError] = useState("");
  const [deleting, setDeleting] = useState(false);
  const [activeModal, setActiveModal] = useState(null);

  useEffect(() => {
    if (!message) return undefined;
    const timeoutId = window.setTimeout(() => setMessage(""), 3000);
    return () => window.clearTimeout(timeoutId);
  }, [message]);

  const change = (event) => setForm((current) => ({ ...current, [event.target.name]: event.target.value }));

  const submit = async (event) => {
    event.preventDefault();
    setError("");
    setMessage("");
    setSaving(true);
    try {
      const { name, email, ...direccionEnvio } = form;
      const data = await updateContactDetails({
        name,
        email,
        direccionEnvio,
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

  const submitPassword = async (event) => {
    event.preventDefault();
    setPasswordError("");
    setPasswordMessage("");
    setChangingPassword(true);
    try {
      const data = await changePassword(passwordForm);
      setPasswordForm({ currentPassword: "", newPassword: "", confirmPassword: "" });
      setPasswordMessage(data.message);
      setActiveModal(null);
    } catch (err) {
      setPasswordError(err.message);
    } finally {
      setChangingPassword(false);
    }
  };

  const submitDeleteAccount = async (event) => {
    event.preventDefault();
    setDeleteError("");
    setDeleting(true);
    try {
      await deleteAccount(deletePassword);
      logout();
      navigate("/", { replace: true });
    } catch (err) {
      setDeleteError(err.message);
      setDeleting(false);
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
            <div className="form-group-login"><label htmlFor="address1">Dirección: </label><input className="search-input" id="address1" name="address1" onChange={change} required type="text" value={form.address1} /></div>
            <div className="form-group-login"><label htmlFor="address2">Piso y puerta: </label><input className="search-input" id="address2" name="address2" onChange={change} required type="text" value={form.address2} /></div>
          </div>
          <div className="register-form-row">
            <div className="form-group-login"><label htmlFor="city">Ciudad: </label><input className="search-input" id="city" name="city" onChange={change} required type="text" value={form.city} /></div>
            <div className="form-group-login"><label htmlFor="state_name">Provincia: </label><input className="search-input" id="state_name" name="state_name" onChange={change} required type="text" value={form.state_name} /></div>
          </div>
          <div className="register-form-row shipping-contact-row">
            <div className="form-group-login"><label htmlFor="country_code">País: </label><StyledSelect id="country_code" name="country_code" onChange={(value) => setForm((current) => ({ ...current, country_code: value }))} options={[{ value: "ES", label: "España" }, { value: "PT", label: "Portugal" }, { value: "FR", label: "Francia" }, { value: "IT", label: "Italia" }, { value: "DE", label: "Alemania" }]} value={form.country_code} /></div>
            <div className="form-group-login"><label htmlFor="zip">Código postal: </label><input className="search-input" id="zip" name="zip" onChange={change} required type="text" value={form.zip} /></div>
            <div className="form-group-login"><label htmlFor="phone">Teléfono (opcional): </label><input className="search-input" id="phone" name="phone" onChange={change} type="tel" value={form.phone} /></div>
          </div>
        </section>
        {error && <div className="mensaje-alerta"><p>{error}</p></div>}
        {message && <div className="mensaje-exito"><p>{message}</p></div>}
        <button className="button-success" disabled={saving} type="submit">{saving ? "Guardando..." : "Guardar cambios"}</button>
      </form>

      <div className="profile-security-actions container">
        <button className="button" onClick={() => setActiveModal("password")} type="button">Cambiar contraseña</button>
        <button className="button logout" onClick={() => setActiveModal("delete")} type="button">Eliminar cuenta</button>
      </div>

      {activeModal === "password" && <div className="modal-overlay" onClick={() => setActiveModal(null)}>
      <form className="modal" onClick={(event) => event.stopPropagation()} onSubmit={submitPassword}>
        <h2>Cambiar contraseña</h2>
        <div className="form-group-login">
          <label htmlFor="currentPassword">Contraseña actual: </label>
          <input className="search-input" id="currentPassword" name="currentPassword" onChange={(event) => setPasswordForm((current) => ({ ...current, currentPassword: event.target.value }))} required type="password" value={passwordForm.currentPassword} />
        </div>
        <div className="form-group-login">
          <label htmlFor="newPassword">Nueva contraseña: </label>
          <input className="search-input" id="newPassword" minLength="6" name="newPassword" onChange={(event) => setPasswordForm((current) => ({ ...current, newPassword: event.target.value }))} required type="password" value={passwordForm.newPassword} />
        </div>
        <div className="form-group-login">
          <label htmlFor="confirmPassword">Repite la nueva contraseña: </label>
          <input className="search-input" id="confirmPassword" minLength="6" name="confirmPassword" onChange={(event) => setPasswordForm((current) => ({ ...current, confirmPassword: event.target.value }))} required type="password" value={passwordForm.confirmPassword} />
        </div>
        {passwordError && <div className="mensaje-alerta"><p>{passwordError}</p></div>}
        {passwordMessage && <div className="mensaje-exito"><p>{passwordMessage}</p></div>}
        <div className="modal-actions"><button className="button-modal secondary" onClick={() => setActiveModal(null)} type="button">Cancelar</button><button className="button-success" disabled={changingPassword} type="submit">{changingPassword ? "Actualizando..." : "Cambiar contraseña"}</button></div>
      </form>
      </div>}

      {activeModal === "delete" && <div className="modal-overlay" onClick={() => setActiveModal(null)}>
      <form className="modal" onClick={(event) => event.stopPropagation()} onSubmit={submitDeleteAccount}>
        <h2>Eliminar cuenta</h2>
        <p>Esta acción es irreversible. Introduce tu contraseña para confirmarla.</p>
        <div className="form-group-login">
          <label htmlFor="deletePassword">Contraseña: </label>
          <input className="search-input" id="deletePassword" name="deletePassword" onChange={(event) => setDeletePassword(event.target.value)} required type="password" value={deletePassword} />
        </div>
        {deleteError && <div className="mensaje-alerta"><p>{deleteError}</p></div>}
        <div className="modal-actions"><button className="button-modal secondary" onClick={() => setActiveModal(null)} type="button">Cancelar</button><button className="button logout" disabled={deleting} type="submit">{deleting ? "Eliminando..." : "Eliminar mi cuenta"}</button></div>
      </form>
      </div>}
    </section>
  </main>;
}

export default ProfilePage;
