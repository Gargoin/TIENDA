import mongoose from "mongoose";

const direccionEnvioSchema = new mongoose.Schema({
    address1: {
        type: String,
        required: true,
        trim: true,
    },
    address2: {
        type: String,
        required: true,
        trim: true,
    },
    city: {
        type: String,
        required: true,
        trim: true,
    },
    state_code: {
        type: String,
        trim: true,
    },
    state_name: {
        type: String,
        required: true,
        trim: true,
    },
    country_code: {
        type: String,
        required: true,
        trim: true,
        uppercase: true,
        minlength: 2,
        maxlength: 2,
    },
    zip: {
        type: String,
        required: true,
        trim: true,
    },
    phone: {
        type: String,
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

