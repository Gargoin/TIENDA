const API_URL = `${import.meta.env.VITE_API_URL}/auth`;

const handleResponse = async (response) => {
    const data = await response.json();

    if (!response.ok) {
        throw new Error(data.message || "Error en la petición");
    };
    
    return data;
    
};

export const register = async (userData) => {

    const response = await fetch (`${API_URL}/register`, {
        method: "POST",
        headers: { "content-Type": "application/json"},
        body: JSON.stringify(userData),
    });

    return handleResponse(response);

};

export const login = async (userData) => {

    const response = await fetch (`${API_URL}/login`, {
        method: "POST",
        headers: { "content-Type": "application/json"},
        body: JSON.stringify(userData),
    });

    return handleResponse(response);

};

export const updateContactDetails = async (contactData) => {
    const token = localStorage.getItem("token");
    const response = await fetch(`${API_URL}/contact`, {
        method: "PUT",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify(contactData),
    });
    return handleResponse(response);
};

export const changePassword = async (passwordData) => {
    const token = localStorage.getItem("token");
    const response = await fetch(`${API_URL}/password`, {
        method: "PUT",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify(passwordData),
    });
    return handleResponse(response);
};

export const deleteAccount = async (password) => {
    const token = localStorage.getItem("token");
    const response = await fetch(`${API_URL}/account`, {
        method: "DELETE",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({ password }),
    });
    return handleResponse(response);
};
