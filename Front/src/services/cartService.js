const API_URL = `${import.meta.env.VITE_API_URL}/cart`;
const GUEST_CART_KEY = "guestEncargos";
const guestCart = () => JSON.parse(localStorage.getItem(GUEST_CART_KEY) || "[]");
const saveGuestCart = (items) => { localStorage.setItem(GUEST_CART_KEY, JSON.stringify(items)); return { items }; };
const sameProductAndSize = (item, itemData) => (
  String(item.producto?._id || item.producto) === String(itemData.producto)
  && String(item.talla || "") === String(itemData.talla || "")
);

const getToken = () => {
  const token = localStorage.getItem("token");
  return token ? `Bearer ${token}` : null;
};

const handleResponse = async (response) => {
  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.message || "Error en la petición");
  }

  return data;
};


export const getCart = async () => {
  if (!getToken()) return { items: guestCart() };
  const token = getToken();

  const response = await fetch(API_URL, {
    headers: {
      Authorization: token,
    },
  });

  return handleResponse(response);
};


export const createCartItem = async (itemData) => {
  if (!getToken()) {
    const items = guestCart();
    const existing = items.find((item) => sameProductAndSize(item, itemData));
    if (existing) existing.cantidad += itemData.cantidad;
    else items.push({ _id: crypto.randomUUID(), producto: itemData.productData, cantidad: itemData.cantidad, talla: itemData.talla, printfulVariantId: itemData.printfulVariantId, printfulProductId: itemData.printfulProductId, printfulVariantName: itemData.printfulVariantName, printfulCatalogVariantId: itemData.printfulCatalogVariantId, precioUnitario: itemData.precioUnitario });
    return saveGuestCart(items);
  }
  const token = getToken();

  const response = await fetch(API_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: token,
    },
    body: JSON.stringify(itemData),
  });

  return handleResponse(response);
};


export const updateCartItem = async (itemId, data) => {
  if (!getToken()) return saveGuestCart(guestCart().map((item) => item._id === itemId ? { ...item, ...data } : item));
  const token = getToken();

  const response = await fetch(`${API_URL}/${itemId}`, {
    method: "PUT",
    headers: {
      "Content-Type": "application/json",
      Authorization: token,
    },
    body: JSON.stringify(data),
  });

  return handleResponse(response);
};


export const deleteCartItem = async (itemId) => {
  if (!getToken()) return saveGuestCart(guestCart().filter((item) => item._id !== itemId));
  const token = getToken();

  const response = await fetch(`${API_URL}/${itemId}`, {
    method: "DELETE",
    headers: {
      Authorization: token,
    },
  });

  return handleResponse(response);
};


export const clearCart = async () => {
  if (!getToken()) return saveGuestCart([]);
  const token = getToken();

  const response = await fetch(API_URL, {
    method: "DELETE",
    headers: {
      Authorization: token,
    },
  });

  return handleResponse(response);
};
