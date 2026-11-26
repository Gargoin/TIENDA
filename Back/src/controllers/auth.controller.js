import User from "../models/User.js";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";

const isEmailValid = (email) => {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
    return emailRegex.test(email);
};

const isPasswordValid = (password) => {
    return password.length >= 6;
};

const getToken = (user) => {
    return jwt.sign({userId: user._id}, process.env.JWT_SECRET, {expiresIn: "7d"});
};

const getUserPayload = (user) => ({
    _id: user._id,
    name: user.name,
    email: user.email,
    admin: user.admin,
    direccionEnvio: user.direccionEnvio,
});

const hasValidShippingAddress = (direccionEnvio) => {
    const camposDireccion = ["tipoVia", "nombreVia", "numero", "ciudad", "provincia", "pais"];
    return direccionEnvio && !camposDireccion.some((campo) => !String(direccionEnvio[campo] || "").trim());
};

export const register = async (req, res) => {

    try {

        const {name, email, direccionEnvio} = req.body;

        const password = String(req.body.password);

        if (!name || !email || !password || !direccionEnvio) {
            return res.status(422).json({message:"Todos los campos son obligatorios"});
        };

        if (!hasValidShippingAddress(direccionEnvio)) {
            return res.status(422).json({message: "Todos los datos de envío son obligatorios"});
        }

        if (!isEmailValid(email)) {
             return res.status(422).json({message: "El formato de correo no es válido."});
        };

        if (!isPasswordValid(password)) {
             return res.status(422).json({message: "La contraseña debe tener al menos 6 caracteres"});
        };

        const userExists = await User.findOne({email});

        if (userExists) {
            return res.status(400).json({message: "El correo ya está registrado"}) 
        };

        const hashedPassword = await bcrypt.hash(password, 10);

        const user = await User.create({
            name,
            email,
            password: hashedPassword,
            direccionEnvio,
        });

        res.status(201).json({
            message: "Usuario registrado correctamente", 
            user: {
                ...getUserPayload(user),
            }
        });

} catch (error) {
   

    res.status(500).json({message: "Error al registrar al usuario"});
}

};

export const login = async (req, res) => {

    try {

        const {email} = req.body;
        const password = String(req.body.password);

        if(!email || !password) {
            res.status(422).json({message: "Todos los campos son obligatorios"});
        };

        if (!isEmailValid(email)) {
             res.status(422).json({message: "El formato de correo no es válido."});
        };

        if (!isPasswordValid(password)) {
            res.status(422).json({message: "La contraseña debe tener al menos 6 caracteres"});
        };

        const user = await User.findOne({email});

        if (!user) {
            res.status(401).json({message: "Credenciales invalidas"});
        }

        const isPasswordCorrect = await bcrypt.compare(password, user.password);

        if(!isPasswordCorrect) {
            res.status(401).json({message: "Credenciales invalidas"});
        }

        const token = getToken(user);

        res.status(200).json({
            message: "Login correcto",
            token, 
            user: getUserPayload(user),
        });

    } catch (error) {

        res.status(500).json({message: "Error al iniciar sesión"});

    }

};

export const updateContactDetails = async (req, res) => {
    try {
        const { name, email, direccionEnvio } = req.body;
        if (!name?.trim() || !email?.trim() || !isEmailValid(email) || !hasValidShippingAddress(direccionEnvio)) {
            return res.status(422).json({ message: "Completa correctamente los datos de contacto y envío." });
        }
        const normalizedEmail = email.trim().toLowerCase();
        const emailInUse = await User.exists({ email: normalizedEmail, _id: { $ne: req.user.userId } });
        if (emailInUse) return res.status(409).json({ message: "El correo ya está registrado." });
        const user = await User.findByIdAndUpdate(req.user.userId, { name: name.trim(), email: normalizedEmail, direccionEnvio }, { new: true, runValidators: true });
        if (!user) return res.status(404).json({ message: "Usuario no encontrado" });
        res.json({ user: getUserPayload(user) });
    } catch (error) {
        res.status(500).json({ message: "No se pudieron actualizar los datos de contacto." });
    }
};
