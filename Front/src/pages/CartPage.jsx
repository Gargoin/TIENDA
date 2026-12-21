import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../hooks/useAuth";
import { getProductById } from "../services/productService";
import { clearCart, deleteCartItem, getCart, updateCartItem } from "../services/cartService";
import { getRequestQuote } from "../services/requestService";

const SIZES = ["XS", "S", "M", "L", "XL"];

function InlineSizeSelect({ disabled, id, onChange, onClose, onToggle, open, options, placeholder, value }) {
  const selectRef = useRef(null);
  const selected = options.find((option) => String(option.value) === String(value));

  useEffect(() => {
    if (!open) return undefined;

    const closeWhenClickingOutside = (event) => {
      if (!selectRef.current?.contains(event.target)) onClose();
    };
    const closeWithEscape = (event) => {
      if (event.key === "Escape") {
        event.preventDefault();
        onClose();
      }
    };

    document.addEventListener("mousedown", closeWhenClickingOutside);
    document.addEventListener("keydown", closeWithEscape);
    return () => {
      document.removeEventListener("mousedown", closeWhenClickingOutside);
      document.removeEventListener("keydown", closeWithEscape);
    };
  }, [onClose, open]);

  return <div className="carrito-select" ref={selectRef}>
    <button aria-expanded={open} aria-haspopup="listbox" className="carrito-control carrito-select-trigger" disabled={disabled} id={id} onClick={onToggle} type="button">{selected?.label || placeholder}</button>
    {open && <div aria-labelledby={id} className="carrito-select-options" role="listbox">
      {options.map((option) => <button aria-selected={String(option.value) === String(value)} key={option.value} onClick={() => onChange(option.value)} role="option" type="button">{option.label}</button>)}
    </div>}
  </div>;
}

function CartPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [cart, setCart] = useState(null);
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState(false);
  const [error, setError] = useState("");
  const [confirmAction, setConfirmAction] = useState(null);
  const [editingItemId, setEditingItemId] = useState(null);
  const [drafts, setDrafts] = useState({});
  const [itemProducts, setItemProducts] = useState({});
  const [loadingOptionsFor, setLoadingOptionsFor] = useState(null);
  const [openSelectorId, setOpenSelectorId] = useState(null);
  const [shippingCost, setShippingCost] = useState(null);

  const formatPrice = (value) => Number(Number(value).toFixed(2)).toString();
  const refreshCart = async () => {
    const data = await getCart();
    const nextCart = data?.items ? data : { items: [] };
    setCart(nextCart);
    if (!user || !nextCart.items.length) {
      setShippingCost(null);
      return;
    }
    try {
      const quote = await getRequestQuote();
      setShippingCost(Number(quote.envio.importe));
    } catch {
      setShippingCost(null);
    }
  };

  useEffect(() => {
    const loadCart = async () => {
      try {
        setLoading(true);
        await refreshCart();
      } catch (loadError) {
        setError(loadError.message);
      } finally {
        setLoading(false);
      }
    };
    loadCart();
  }, [user]);

  const getItemProduct = (item) => itemProducts[item._id] || item.producto;
  const getItemVariants = (item) => getItemProduct(item)?.printful?.variants || [];
  const isPrintfulItem = (item) => Boolean(item.printfulVariantId || getItemVariants(item).length);

  const startEditing = async (item) => {
    setError("");
    setEditingItemId(item._id);
    setDrafts((current) => ({
      ...current,
      [item._id]: {
        cantidad: String(item.cantidad),
        talla: item.talla || item.printfulOptions?.find((option) => SIZES.includes(option)) || "",
        printfulVariantId: item.printfulVariantId ? String(item.printfulVariantId) : "",
      },
    }));

    if (!item.printfulVariantId || itemProducts[item._id]) return;
    try {
      setLoadingOptionsFor(item._id);
      const product = await getProductById(item.producto._id);
      setItemProducts((current) => ({ ...current, [item._id]: product }));
    } catch (loadError) {
      setError(loadError.message || "No se pudieron cargar las opciones del producto.");
    } finally {
      setLoadingOptionsFor(null);
    }
  };

  const updateDraft = (itemId, field, value) => {
    setDrafts((current) => ({ ...current, [itemId]: { ...current[itemId], [field]: value } }));
  };

  const saveItem = async (item) => {
    const draft = drafts[item._id];
    const quantity = Number(draft?.cantidad);
    const product = getItemProduct(item);
    if (!Number.isInteger(quantity) || quantity < 1) {
      setError("La cantidad debe ser un número entero mayor que cero.");
      return;
    }
    if (isPrintfulItem(item) && !draft?.printfulVariantId) {
      setError("Selecciona una talla o variante antes de guardar.");
      return;
    }
    const selectedTalla = draft?.talla || item.talla || "";
    if (!isPrintfulItem(item) && product?.categoria === "Camiseta" && !selectedTalla) {
      setError("Selecciona una talla antes de guardar.");
      return;
    }

    const payload = { cantidad: quantity };
    if (isPrintfulItem(item)) payload.printfulVariantId = Number(draft.printfulVariantId);
    if (!isPrintfulItem(item) && product?.categoria === "Camiseta") payload.talla = selectedTalla;

    try {
      setUpdating(true);
      await updateCartItem(item._id, payload);
      await refreshCart();
      setEditingItemId(null);
      setOpenSelectorId(null);
      window.dispatchEvent(new Event("cartUpdated"));
    } catch (saveError) {
      setError(saveError.message);
    } finally {
      setUpdating(false);
    }
  };

  const handleDeleteItem = async (itemId) => {
    try {
      setUpdating(true);
      await deleteCartItem(itemId);
      await refreshCart();
      window.dispatchEvent(new Event("cartUpdated"));
    } catch (deleteError) {
      setError(deleteError.message);
    } finally {
      setUpdating(false);
    }
  };

  const handleClearCart = async () => {
    try {
      setUpdating(true);
      await clearCart();
      await refreshCart();
      window.dispatchEvent(new Event("cartUpdated"));
    } catch (clearError) {
      setError(clearError.message);
    } finally {
      setUpdating(false);
    }
  };

  if (loading) return <div className="container"><p className="cargando">Cargando encargos...</p></div>;
  if (error && (!cart || !cart.items)) return <div className="container"><p className="mensaje-error">{error}</p></div>;

  if (!cart || cart.items.length === 0) {
    return <main><section className="detalle-producto"><div className="container-detalle container"><div className="mensaje-no-econtrado"><h2>No has añadido productos a tus encargos</h2><button className="button" onClick={() => navigate("/")}>Ver catálogo</button></div></div></section></main>;
  }

  const getItemUnitPrice = (item) => item.precioUnitario ?? item.producto.precio;
  const total = cart.items.reduce((amount, item) => amount + (getItemUnitPrice(item) * item.cantidad), 0);
  const orderTotal = total + (shippingCost ?? 0);

  return (
    <main>
      <section className="carrito">
        <div className="container">
          <div className="carrito-heading"><h1>Tus encargos</h1><p>Revisa los productos antes de enviar tu solicitud. No se realizará ningún cobro en este paso.</p></div>
          {error && <div className="mensaje-alerta carrito-alerta"><p>{error}</p></div>}

          <div className="carrito-lista">
            {cart.items.map((item) => {
              const editing = editingItemId === item._id;
              const draft = drafts[item._id] || {};
              const product = getItemProduct(item);
              const variants = getItemVariants(item);
              const storedTalla = item.talla || item.printfulOptions?.find((option) => SIZES.includes(option)) || "";
              const selectedVariant = variants.find((variant) => String(variant.id) === String(draft.printfulVariantId));
              const editedQuantity = Number(draft.cantidad);
              const displayedQuantity = editing && Number.isFinite(editedQuantity) ? editedQuantity : item.cantidad;
              const selectedVariantPrice = Number(selectedVariant?.price);
              const displayedUnitPrice = editing && Number.isFinite(selectedVariantPrice) ? selectedVariantPrice : getItemUnitPrice(item);
              const displayedLinePrice = displayedUnitPrice * displayedQuantity;
              return (
                <article key={item._id} className={`carrito-item ${item.producto.categoria}${editing ? " carrito-item-editando" : ""}`}>
                  <div className="carrito-info">
                    <img className="carrito-imagen" src={item.producto.imagen} alt={item.producto.nombre} />
                    <div className="carrito-copy">
                      <h3>{item.producto.nombre}</h3>
                      <div className="carrito-meta">
                        <p className={`categoria ${item.producto.categoria}`}>{item.producto.categoria}</p>
                        {!isPrintfulItem(item) && item.talla && <p><span className="carrito-detalle-etiqueta">Talla:</span>{editing ? <InlineSizeSelect id={`talla-${item._id}`} onChange={(value) => { updateDraft(item._id, "talla", value); setOpenSelectorId(null); }} onClose={() => setOpenSelectorId(null)} onToggle={() => setOpenSelectorId(openSelectorId === item._id ? null : item._id)} open={openSelectorId === item._id} options={SIZES.map((size) => ({ value:size, label:size }))} placeholder="Selecciona talla" value={draft.talla || item.talla} /> : <strong>{item.talla}</strong>}</p>}
                        {isPrintfulItem(item) && (storedTalla || item.producto.categoria === "Camiseta") && <p><span className="carrito-detalle-etiqueta">Talla:</span>{editing ? <InlineSizeSelect disabled={loadingOptionsFor === item._id || variants.length === 0} id={`variante-${item._id}`} onChange={(value) => { updateDraft(item._id, "printfulVariantId", value); setOpenSelectorId(null); }} onClose={() => setOpenSelectorId(null)} onToggle={() => setOpenSelectorId(openSelectorId === item._id ? null : item._id)} open={openSelectorId === item._id} options={variants.map((variant) => ({ value:variant.id, label:variant.name.split(" / ").at(-1) }))} placeholder="Cargando opciones…" value={draft.printfulVariantId} /> : <strong>{selectedVariant?.name.split(" / ").at(-1) || storedTalla}</strong>}</p>}
                        <p><span className="carrito-detalle-etiqueta">Cantidad:</span>{editing ? <input className="carrito-control carrito-cantidad quantity-control" id={`cantidad-${item._id}`} min="1" step="1" style={{ width:`calc(${Math.max(1, String(draft.cantidad || "").length)}ch + 2rem)` }} type="number" value={draft.cantidad} onChange={(event) => updateDraft(item._id, "cantidad", event.target.value)} /> : <strong>{item.cantidad}</strong>}</p>
                        <p className="carrito-precio"><span className="carrito-detalle-etiqueta">Precio:</span><strong>{formatPrice(displayedLinePrice)} €</strong></p>
                      </div>
                    </div>
                  </div>

                  <div className="botonera carrito-acciones">
                    <button className="button" disabled={updating || loadingOptionsFor === item._id} onClick={() => editing ? saveItem(item) : startEditing(item)}>{updating && editing ? "Guardando..." : editing ? "Guardar" : "Editar"}</button>
                    {editing && <button className="button" disabled={updating} onClick={() => { setEditingItemId(null); setOpenSelectorId(null); setError(""); }}>Cancelar</button>}
                    <button aria-label={`Eliminar ${item.producto.nombre}`} className="button logout" disabled={updating} onClick={() => setConfirmAction({ type: "deleteItem", item })}>X</button>
                  </div>
                </article>
              );
            })}
          </div>

          <div className="botonera solo"><button className="button logout" disabled={updating} onClick={() => setConfirmAction({ type: "clearCart" })}>Vaciar encargos</button></div>
          <div className="carrito-total"><p>{!user ? <strong>Los gastos de envío se calcularán más tarde.</strong> : <>Gastos de envío: <strong>{shippingCost === null ? "Pendiente de calcular" : `${formatPrice(shippingCost)} €`}</strong></>}</p><h4>Total:<strong className="total-verde"> {formatPrice(orderTotal)} €</strong></h4><p>El envío y el importe definitivo se confirmarán antes del pago.</p><div className="botonera"><button className="button" onClick={() => navigate("/")}>Seguir viendo el catálogo</button><button className="button-success" onClick={() => navigate("/orden")} type="button">Enviar solicitud de encargo</button></div></div>

          {confirmAction && <div className="modal-overlay" onClick={() => setConfirmAction(null)}><div className="modal" onClick={(event) => event.stopPropagation()}><h2>{confirmAction.type === "clearCart" ? "Vaciar encargos" : "Eliminar producto"}</h2><p>{confirmAction.type === "clearCart" ? "¿Seguro que quieres vaciar todos tus encargos?" : <>¿Eliminar <strong>{confirmAction.item.producto.nombre}</strong> de tus encargos?</>}</p><div className="modal-actions"><button className="button-modal secondary" onClick={() => setConfirmAction(null)}>Cancelar</button><button className="button-modal danger" disabled={updating} onClick={async () => { if (confirmAction.type === "clearCart") await handleClearCart(); else await handleDeleteItem(confirmAction.item._id); setConfirmAction(null); }}>{updating ? "Procesando..." : "Confirmar"}</button></div></div></div>}
        </div>
      </section>
    </main>
  );
}

export default CartPage;
