import {useState, useEffect} from "react";
import { EyeIcon, EyeSlashIcon } from "@heroicons/react/24/outline";
import { useNavigate } from "react-router-dom";
import {register} from "../services/authService";
import StyledSelect from "../components/StyledSelect";


const initialForm = {
    name: "",
    email: "",
    emailConfirm: "",
    password: "",
    passwordConfirm: "",
    address1: "",
    address2: "",
    city: "",
    state_code: "",
    state_name: "",
    country_code: "ES",
    zip: "",
    phone: "",
};

const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function RegisterPage() {

    const [form, setForm] = useState(initialForm);
    const [message, setMessage] = useState("");
    const navigate = useNavigate();
    const [error, setError] = useState(null);
    const [showPassword, setShowPassword] = useState(false);
    const [showPasswordConfirm, setShowPasswordConfirm] = useState(false);
    const [loading, setLoading] = useState(false);
    const isDisabled = loading;

    const handleChange = (event) => {
        const {name, value} = event.target;
        setForm({...form, [name]: value,})
    };

    const validateForm = () => {

    if(!form.name.trim()) {
        return "El nombre de usuario es obligatorio";
    }

    if (!form.email.trim()) {
      return "El correo electrónico es obligatorio";
    }

    if (!emailRegex.test(form.email)) {
      return "El correo electrónico no es válido";
    }

    if (!emailRegex.test(form.emailConfirm)) {
      return "El correo electrónico no es válido";
    }

    if (form.emailConfirm != form.email) {
      return "Los correos no coinciden";
    }



    if (!form.password.trim()) {
      return "La contraseña es obligatoria";
    }

    if (form.password != form.passwordConfirm){
        return "Las contraseñas no coinciden";
    }

    const addressFields = ["address1", "address2", "city", "state_name", "country_code", "zip"];
    if (addressFields.some((field) => !form[field].trim())) {
        return "Completa todos los datos de envío";
    }

    return null;
    };

    const handleSubmit = async (event) => {
        event.preventDefault();

        try {
            setError("");
            setMessage("");

            const validationError = validateForm();

            if (validationError) {
                setError(validationError);
            return;
            }

        setError(null);
        setLoading(true);

        const userData = {
            name: form.name.trim(),   
            email: form.email.trim(),
            password: form.password,
            direccionEnvio: Object.fromEntries(Object.entries({ ...form }).filter(([key]) => ["address1", "address2", "city", "state_code", "state_name", "country_code", "zip", "phone"].includes(key)).map(([key, value]) => [key, value.trim()])),
        };

        const data = await register (userData);

        setMessage(data.message || "Usuario registrado correctamente");

        setTimeout(() => {
            navigate("/auth/login");
            setLoading(false);
        }, 2000);
        
        setForm(initialForm);


        } catch (error) {
            setError(error.message);
            
        }
    }


    return (
        <main>
            <section className="auth-section">
                <div className="container">

                    {message && (<div className="mensaje-exito container"><p>{message}</p></div>)}

                    {!message && (

                        <form className="product-form container" onSubmit={handleSubmit}>

                        <h1>Crea tu usuario</h1>
                        
                        <div className="form-group-login">
                            <label htmlFor="name">Nombre: </label>
                            <input className="search-input" placeholder="Nombre de usuario" type="name" name="name" id="name" value={form.name} onChange={handleChange}/>
                        </div>

                        <div className="register-form-row">
                            <div className="form-group-login">
                                <label htmlFor="email">Correo: </label>
                                <input className="search-input" placeholder="Email" type="email" name="email" id="email" value={form.email} onChange={handleChange}/>
                            </div>
                            <div className="form-group-login">
                                <label htmlFor="emailConfirm">Confirma tu correo: </label>
                                <input className="search-input" placeholder="Confirma tu correo" type="email" name="emailConfirm" id="emailConfirm" value={form.emailConfirm} onChange={handleChange}/>
                            </div>
                        </div>

                        <div className="register-form-row">
                            <div className="form-group-login">
                                <label htmlFor="password">Contraseña: </label>
                                <div className="password-wrapper">
                                    <input className="search-input" placeholder="Contraseña" type={showPassword ? "text" : "password"} name="password" id="password" value={form.password} onChange={handleChange}/>
                                    <button type="button" onClick={() => setShowPassword(!showPassword)}>
                                        {showPassword ? (<EyeSlashIcon className="icon" />) : (<EyeIcon className="icon" />)} 
                                    </button>
                                </div>
                            </div>
                            <div className="form-group-login">
                                <label htmlFor="passwordConfirm">Confirma tu contraseña: </label>
                                <div className="password-wrapper">
                                    <input className="search-input" placeholder="Confirma tu contraseña" type={showPasswordConfirm ? "text" : "password"} name="passwordConfirm" id="passwordConfirm" value={form.passwordConfirm} onChange={handleChange}/>
                                    <button type="button" onClick={() => setShowPasswordConfirm(!showPasswordConfirm)}>
                                        {showPasswordConfirm ? (<EyeSlashIcon className="icon" />) : (<EyeIcon className="icon" />)} 
                                    </button>
                                </div>
                            </div>
                        </div>

                        <section className="shipping-address-fields" aria-labelledby="shipping-address-title">
                            <h2 id="shipping-address-title">Datos de envío</h2>
                            <div className="register-form-row">
                                <div className="form-group-login">
                                    <label htmlFor="address1">Dirección: </label>
                                    <input className="search-input" placeholder="Calle y número" type="text" name="address1" id="address1" value={form.address1} onChange={handleChange}/>
                                </div>
                                <div className="form-group-login">
                                    <label htmlFor="address2">Piso y puerta: </label>
                                    <input className="search-input" placeholder="Piso, puerta, portal..." type="text" name="address2" id="address2" value={form.address2} onChange={handleChange}/>
                                </div>
                            </div>
                            <div className="register-form-row">
                                <div className="form-group-login">
                                    <label htmlFor="city">Ciudad: </label>
                                    <input className="search-input" placeholder="Ciudad" type="text" name="city" id="city" value={form.city} onChange={handleChange}/>
                                </div>
                                <div className="form-group-login">
                                    <label htmlFor="state_name">Provincia: </label>
                                    <input className="search-input" placeholder="Provincia o estado" type="text" name="state_name" id="state_name" value={form.state_name} onChange={handleChange}/>
                                </div>
                            </div>
                            <div className="register-form-row shipping-contact-row">
                                <div className="form-group-login">
                                    <label htmlFor="country_code">País: </label>
                                    <StyledSelect id="country_code" name="country_code" onChange={(value) => setForm({ ...form, country_code: value })} options={[{ value: "ES", label: "España" }, { value: "PT", label: "Portugal" }, { value: "FR", label: "Francia" }, { value: "IT", label: "Italia" }, { value: "DE", label: "Alemania" }]} value={form.country_code}/>
                                </div>
                                <div className="form-group-login">
                                    <label htmlFor="zip">Código postal: </label>
                                    <input className="search-input" placeholder="Código postal" type="text" name="zip" id="zip" value={form.zip} onChange={handleChange}/>
                                </div>
                                <div className="form-group-login">
                                    <label htmlFor="phone">Teléfono (opcional): </label>
                                    <input className="search-input" type="tel" name="phone" id="phone" value={form.phone} onChange={handleChange}/>
                                </div>
                            </div>
                        </section>
                            
                            {error && (<div className="mensaje-alerta"><p>{error}</p></div>)}

                            <button type="submit" className="button" disabled={isDisabled}> {loading ? "Creando usuario..." : "Crear usuario"}</button>

                        </form>
                    )}
                </div>
            </section>
        </main>



    );
}

export default RegisterPage;
