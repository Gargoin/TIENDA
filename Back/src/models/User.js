import mongoose from "mongoose";

const direccionEnvioSchema = new mongoose.Schema({
    tipoVia: {
        type: String,
        required: true,
        trim: true,
    },
    nombreVia: {
        type: String,
        required: true,
        trim: true,
    },
    numero: {
        type: String,
        required: true,
        trim: true,
    },
    ciudad: {
        type: String,
        required: true,
        trim: true,
    },
    provincia: {
        type: String,
        required: true,
        trim: true,
    },
    pais: {
        type: String,
        required: true,
        trim: true,
    },
}, { _id: false });

const userSchema = new mongoose.Schema({
    name: {
        type: String,
        required: true,
        trim: true,
    },

    email: {
        type: String,
        required: true,
        trim: true,
        unique: true,
        lowercase: true

    },
    password: {
        type: String,
        required: true
    },
    direccionEnvio: {
        type: direccionEnvioSchema,
        required: true,
    },
    admin: {
        type: Boolean,
        default: false,
    },
},
{
    timestamps: true,
});

const User = mongoose.model("User", userSchema);

export default User;

