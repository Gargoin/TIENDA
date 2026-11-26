const API_BASE_URL = import.meta.env.VITE_API_URL;
const API_URL = `${API_BASE_URL}/products`;

const getToken = () => {
    const token =localStorage.getItem("token");
    return token ? `Bearer ${token}`: null;
}

const handleResponse = async (response) => {
    const data = await response.json();

    if (!response.ok) {
        throw new Error(data.message || "Error en la petición");
    };
    
    return data;
    
};

export const getProducts = async (page = 1, limit = 6, sortBy = "createdAt", order ="asc", categoria ="Todas las categorías") => {

    const queryParams = new URLSearchParams({
        page,
        limit,
        sortBy,
        order,
        categoria,
    })

    const response = await fetch(`${API_URL}?${queryParams.toString()}`);

    return handleResponse(response);

};


export const getProductById = async (id) =>  {

    const response = await fetch(`${API_URL}/${id}`);

    return handleResponse(response);
};

export const uploadProductImage = async (file) => {
    const token = getToken();

    if (!token) {
        throw new Error("No autorizado");
    }

    const formData = new FormData();
    formData.append("image", file);

    const response = await fetch(`${API_BASE_URL}/uploads/product-image`, {
        method: "POST",
        headers: { Authorization: token },
        body: formData,
    });

    return handleResponse(response);
};

export const createProduct = async (productData) => {

    const token = getToken();

    if (!token) {
        throw new Error ("no autorizado");
    }

    const response = await fetch(API_URL, {
        method: "POST",
        headers:{"Content-Type": "application/json", Authorization: token},
        body: JSON.stringify(productData),
    });

    return handleResponse(response);
};


export const updateProduct = async (productData, productId) => {

    const token = getToken();

    if (!token) {
        throw new Error ("No autorizado");
    }

    const response = await fetch(`${API_URL}/${productId}`, {
        method: "PUT",
        headers:{"Content-Type": "application/json", Authorization: token},
        body: JSON.stringify(productData),
    });

    return handleResponse(response);

};

export const deleteProduct = async (productId) => {

    const token = getToken();

    if (!token) {
        throw new Error ("No autorizado");
    }

    const response = await fetch(`${API_URL}/${productId}`, {
        method: "DELETE",
        headers: {Authorization: token},
    });

    return handleResponse(response);
    
}
