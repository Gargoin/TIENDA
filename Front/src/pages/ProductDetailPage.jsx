import { useParams, Link, useNavigate } from "react-router-dom";
import { getProductById, deleteProduct,} from "../services/productService";
import { getCart, updateCartItem, createCartItem,} from "../services/cartService";
import { useState, useEffect } from "react";
import { useAuth } from "../hooks/useAuth";
import StyledSelect from "../components/StyledSelect";

const normalizeOption = (value) => String(value || "").toLowerCase().replace(/\s/g, "").replace(/x/g, "×");

const optionValues = (variant) => (variant?.options || []).map((option) => (
  typeof option === "string" ? option : option?.value || option?.name || ""
));

const getVariantSize = (variant) => {
  if (variant?.size) return String(variant.size);
  const values = [variant?.name, ...optionValues(variant)].filter(Boolean);
  return values.map((value) => String(value).match(/(?:A[0-9]|\d+(?:[.,]\d+)?\s*[×x]\s*\d+(?:[.,]\d+)?)(?:\s*(?:cm|in|″))?/i)?.[0]).find(Boolean) || "";
};

const getFrameColor = (variant) => {
  if (variant?.color) return String(variant.color);
  return optionValues(variant).find((value) => normalizeOption(value) !== normalizeOption(getVariantSize(variant))) || "Marco estándar";
};

function ProductDetailPage() {
  const { user } = useAuth();
  const { id } = useParams();
  const navigate = useNavigate();

  const [product, setProduct] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const [imageZoom, setImageZoom] = useState(false);
  const [productToDelete, setProductToDelete] = useState(null);

  const [quantity, setQuantity] = useState("1");
  const [size, setSize] = useState("");
  const [printfulVariantId, setPrintfulVariantId] = useState("");
  const [printSize, setPrintSize] = useState("");
  const [framed, setFramed] = useState(false);
  const [frameColor, setFrameColor] = useState("");
  const [cartItemId, setCartItemId] = useState(null);

 
  useEffect(() => {
    const loadProduct = async () => {
      try {
        setLoading(true);
        const data = await getProductById(id);
        setProduct(data);
        setPrintfulVariantId(data.printful?.variants?.[0]?.id?.toString() || "");
        setPrintSize(getVariantSize(data.printful?.variants?.[0]) || "");
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };

    loadProduct();
  }, [id]);

  
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const itemId = params.get("itemId");

    if (!itemId) return;

    const loadCartItem = async () => {
      try {
        const cart = await getCart();

        const item = cart.items.find((i) => i._id === itemId);
        if (!item) return;

        setCartItemId(item._id);
        setQuantity(String(item.cantidad));
        setSize(item.talla || "");
        if (item.printfulVariantId) setPrintfulVariantId(String(item.printfulVariantId));
      } catch (err) {
        setError(err.message);
      }
    };

    loadCartItem();
  }, []);

  const printfulVariants = product?.printful?.variants || [];
  const isPrintfulProduct = printfulVariants.length > 0;
  const isPrint = product?.categoria === "Print" && isPrintfulProduct;
  const printSizes = [...new Set(printfulVariants.map(getVariantSize).filter(Boolean))];
  const framedVariants = product?.printful?.framed?.variants || [];
  const framedForSize = framedVariants.filter((variant) => normalizeOption(getVariantSize(variant)) === normalizeOption(printSize));
  const canFrame = isPrint && framedForSize.length > 0;
  const frameColors = [...new Set(framedForSize.map(getFrameColor).filter(Boolean))];
  const activePrintVariants = framed && canFrame ? framedForSize : printfulVariants.filter((variant) => normalizeOption(getVariantSize(variant)) === normalizeOption(printSize));
  const selectedPrintfulVariant = isPrint
    ? activePrintVariants.find((variant) => !framed || getFrameColor(variant) === frameColor) || activePrintVariants[0]
    : printfulVariants.find((variant) => String(variant.id) === String(printfulVariantId));
  const displayedPrice = selectedPrintfulVariant?.price || product?.precio;
  const displayedCurrency = selectedPrintfulVariant?.currency || "EUR";
  const needsSize = product?.categoria === "Camiseta" && !isPrintfulProduct;
  const outOfStock = isPrintfulProduct ? printfulVariants.length === 0 : product?.stock === 0;

const validateCart = () => {
  const qtyNumber = Number(quantity);

  if (!quantity || quantity === "") {
    return "Indica la cantidad.";
  }

  if (!Number.isInteger(qtyNumber)) {
    return "La cantidad debe ser un número entero.";
  }

  if (qtyNumber <= 0) {
    return "La cantidad debe ser mayor que 0.";
  }

  if (needsSize && !size) {
    return "Selecciona una talla.";
  }

  if (isPrintfulProduct && !selectedPrintfulVariant) {
    return "Selecciona una talla o variante válida.";
  }

  return null;
};
  
  const handleCart = async () => {
    
    if (!product) return;

     const validationError = validateCart();

    if (validationError) {
      setError(validationError);
      return;
    }

    setError("");

    
    try {
      setSaving(true);

      const payload = {
        cantidad: Number(quantity),
        talla: product.categoria === "Camiseta"
          ? (needsSize ? size : selectedPrintfulVariant?.size || selectedPrintfulVariant?.name?.split(" / ").at(-1))
          : undefined,
        ...(isPrintfulProduct ? { printfulVariantId: selectedPrintfulVariant?.id } : {}),
      };

      if (cartItemId) {
        await updateCartItem(cartItemId, payload);
        setMessage("Encargo actualizado");
      } else {
        await createCartItem({
          producto: product._id,
          ...payload,
          productData: product,
          printfulProductId: product.printful?.syncProductId,
          printfulVariantName: selectedPrintfulVariant?.name,
          printfulCatalogVariantId: selectedPrintfulVariant?.variantId,
          precioUnitario: Number(displayedPrice),
        });
        window.dispatchEvent(new Event("cartUpdated"));
        setMessage("Añadido a tus encargos");
      }

      setTimeout(() => navigate("/cart"), 600);
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  
  const handleDelete = async (productId) => {
    try {
      setSaving(true);
      await deleteProduct(productId);
      setMessage("Producto eliminado correctamente");

      setTimeout(() => navigate("/"), 1000);
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  
  if (loading) {
    return (
      <div className="container">
        <p className="cargando">Cargando producto...</p>
      </div>
    );
  }

 
  if (!product) {
    return (
      <main>
        <section className="detalle-producto">
          <div className="container-detalle container">
            <div className="mensaje-no-econtrado">
            <h2>Producto no encontrado</h2>
            <Link className="button" to="/">Volver</Link>
            </div>
          </div>
        </section>
      </main>
    );
  }

  return (
    <main>
      <section className="detalle-producto">

        {message && (<div className="mensaje-exito container"><p>{message}</p></div>)}

        {!message && (
        <div className="container-detalle container">

          <img src={product.imagenDetalle} alt={product.nombre} className="detalle-image" onClick={() => setImageZoom(true)}/>

          <div className="detalle-producto-content">

            <h1>{product.nombre}</h1>
            <h3>{displayedPrice} {displayedCurrency === "EUR" ? "€" : displayedCurrency}</h3>
            <p className="shipping-note">más gastos de envío</p>
            <p>{product.descripcion}</p>

            {outOfStock && (
              <div className="mensaje-alerta">
                <p>Producto no disponible para encargo</p>
              </div>
            )}
           
            {error && (
              <div className="mensaje-alerta">
                <p>{error}</p>
              </div>
            )}

            {!outOfStock && isPrint && (
              <div className="selectores-producto">
                <div className="form-group-selectores talla">
                  <label htmlFor="print-size">Medida</label>
                  <StyledSelect id="print-size" value={printSize} onChange={(value) => { setPrintSize(value); setFramed(false); setFrameColor(""); }} options={printSizes.map((option) => ({ value:option, label:option }))} />
                </div>
                {canFrame && (
                  <div className="form-group-selectores">
                    <label htmlFor="framed"><input id="framed" type="checkbox" checked={framed} onChange={(event) => { setFramed(event.target.checked); setFrameColor(event.target.checked ? frameColors[0] || "" : ""); }} /> Enmarcado</label>
                  </div>
                )}
                {framed && frameColors.length > 1 && (
                  <div className="form-group-selectores talla">
                    <label htmlFor="frame-color">Color del marco</label>
                    <StyledSelect id="frame-color" value={frameColor} onChange={setFrameColor} options={frameColors.map((color) => ({ value:color, label:color }))} />
                  </div>
                )}
              </div>
            )}

            {!outOfStock && isPrintfulProduct && !isPrint && (
              <div className="selectores-producto">
                <div className="form-group-selectores talla">
                  <label htmlFor="printful-variant">Talla</label>
                  <StyledSelect id="printful-variant" value={printfulVariantId} onChange={setPrintfulVariantId} options={printfulVariants.map((variant) => ({ value:variant.id, label:variant.name.split(" / ").at(-1) }))} />
                </div>
              </div>
            )}

            {outOfStock && (
              <div className="botonera solo">
               <Link className="button" to="/">Volver</Link>
              </div>
            )}

            {!outOfStock && (
              <>
              <div className="selectores-producto">
                <div className="form-group-selectores">
                  <label htmlFor="cantidad">Cantidad</label>
                  <input className="carrito-control carrito-cantidad quantity-control" id="cantidad" min="1" step="1" style={{ width:`calc(${Math.max(1, String(quantity || "").length)}ch + 2rem)` }} type="number" value={quantity} onChange={(e) => setQuantity(e.target.value)}/>
                </div>

            {needsSize && (
                  <div className="form-group-selectores talla">
                    <label htmlFor="talla">Talla</label>
                    <StyledSelect id="talla" value={size} onChange={setSize} options={[{ value:"", label:"Selecciona talla" }, ...["XS", "S", "M", "L", "XL"].map((option) => ({ value:option, label:option }))]} />
                  </div>
                  
                )}

              </div>

              {user && user.admin &&
                  <div className="botones-admin-detalle">
                    <Link className="button-crear" to={`/edit/${product._id}`}>Editar</Link>
                    <Link className="button-crear"  onClick={() => setProductToDelete(product)}>Borrar</Link>
                  </div>}

                <div className="botonera dos">
                  <button className="button" disabled={saving} onClick={handleCart}>
                      {saving ? "Procesando..." : cartItemId ? "Actualizar encargo" : "Añadir a encargos"}
                  </button>

                  <Link className="button" to="/">Volver</Link>
                </div>
              </>
            )}

          </div>
        </div>
        )}
       
        {imageZoom && (
          <div className="image-overlay" onClick={() => setImageZoom(false)}>
            <div className="image-overlay-content" onClick={(e) => e.stopPropagation()}>
              <img src={product.imagenDetalle} alt={product.nombre}/>
              <button className="button-modal danger image-close" onClick={() => setImageZoom(false)}> X </button>
            </div>
          </div>
        )}

        
        {productToDelete && (
          <div className="modal-overlay" onClick={() => setProductToDelete(null)}>
            <div className="modal" onClick={(e) => e.stopPropagation()}>

              <h2>Eliminar producto</h2>
              <p>
                ¿Eliminar <strong>{productToDelete.nombre}</strong>?
              </p>

              <div className="modal-actions">

                <button className="button-modal secondary" onClick={() => setProductToDelete(null)}>Cancelar</button>
                <button className="button-modal danger" disabled={saving} onClick={() => handleDelete(productToDelete._id)}>{saving ? "Eliminando..." : "Eliminar"}</button>

              </div>
            </div>
          </div>
        )}

      </section>
    </main>
  );
}

export default ProductDetailPage;
