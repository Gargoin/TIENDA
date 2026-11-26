import { useState, useEffect } from "react";
import { useParams, Link, useNavigate } from "react-router-dom";
import { createProduct, updateProduct, getProductById } from "../services/productService";
import ImageUploadField from "../components/ImageUploadField";
import StyledSelect from "../components/StyledSelect";

const initialForm = {
  nombre: "",
  imagen: "",
  imagenDetalle: "",
  descripcion: "",
  categoria: "",
  printfulSyncProductId: "",
  printFinish: "mate",
  printfulFramedSyncProductId: "",
};

function ProductFormPage({}) {
  
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const [form, setForm] = useState(initialForm);

  const { id } = useParams();
 

  const isEdit = Boolean(id);



  useEffect(() => {

    if (!isEdit) {
      setForm(initialForm);
      return;
    }



    const loadProduct = async () => {

      try {

        setLoading(true);
        const data = await getProductById(id);

        setForm({
          nombre: data.nombre,
          imagen: data.imagen,
          imagenDetalle: data.imagenDetalle,
          descripcion: data.descripcion,
          categoria: data.categoria,
          printfulSyncProductId: data.printfulSyncProductId || "",
          printFinish: data.printFinish || "mate",
          printfulFramedSyncProductId: data.printfulFramedSyncProductId || "",
        });

      } catch (error) {

        setError(error.message || "Error al cargar el producto");

      } finally {

        setLoading(false);

      }
    };

    loadProduct();

  }, [id, isEdit]);

  const handleChange = (event) => {
    const { name, value } = event.target;

     setError("");

    setForm((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleImageUploaded = (field, imageUrl) => {
    setForm((prev) => ({ ...prev, [field]: imageUrl }));
    setError("");
  };

  const validateForm = () => {
    if (!form.nombre.trim()) {
      return "Ingresa el nombre del producto.";
    }

    if (form.nombre.trim().length < 3) {
      return "El nombre debe tener al menos 3 caracteres"
    }

    if (!form.descripcion.trim()) {
      return "Es necesaria la descripción del producto.";
    }

      if (form.descripcion.trim().length < 30) {
      return "La descripción debe tener al menos 30 caracteres.";
    }

    if (!form.categoria) {
      return "Falta indicar una categoría del producto.";
    }

    if (form.printfulSyncProductId && (!Number.isInteger(Number(form.printfulSyncProductId)) || Number(form.printfulSyncProductId) < 1)) {
      return "El ID de producto de Printful debe ser un número entero positivo.";
    }

    if (!form.printfulSyncProductId) {
      return "Indica el ID de producto de Printful.";
    }

    if (form.printfulFramedSyncProductId && (!Number.isInteger(Number(form.printfulFramedSyncProductId)) || Number(form.printfulFramedSyncProductId) < 1)) {
      return "El ID de producto enmarcado de Printful debe ser un número entero positivo.";
    }

    if (form.categoria === "Print" && form.printFinish === "mate" && form.printfulFramedSyncProductId === form.printfulSyncProductId && form.printfulFramedSyncProductId) {
      return "El producto enmarcado debe tener un ID de Printful distinto del póster base.";
    }

    if (!form.imagen.trim()) {
      return "Es necesaria una URL para la imagen del producto.";
    }

    if (!form.imagenDetalle.trim()) {
      return "Falta la URL para la imagen del detalle del producto.";
    }

    return null;
  };

  const handleSubmit = async (event) => {
  
    event.preventDefault();
    if (saving) return;

    const validationError = validateForm();

    if (validationError) {
      setError(validationError);
      return;
    }

    setError("");
    setSaving(true);

    const productData = {
      nombre: form.nombre.trim(),
      imagen: form.imagen.trim(),
      imagenDetalle: form.imagenDetalle.trim(),
      descripcion: form.descripcion.trim(),
      categoria: form.categoria.trim(),
      printfulSyncProductId: form.printfulSyncProductId ? Number(form.printfulSyncProductId) : null,
      printFinish: form.categoria === "Print" ? form.printFinish : null,
      printfulFramedSyncProductId: form.categoria === "Print" && form.printFinish === "mate" && form.printfulFramedSyncProductId
        ? Number(form.printfulFramedSyncProductId)
        : null,
    };

    try {

      if (isEdit) {

        await updateProduct(productData, id);

      } else {

        await createProduct(productData);

      } 

      setMessage("Producto guardado correctamente.");

      setTimeout(() => {
        navigate("/");
      }, 2000);

    } catch (error) {
      console.error(error);

      

      setError(
        error?.message || "Ha ocurrido un error al guardar el producto."
      );

    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="container">
        <p>Cargando producto...</p>
      </div>
    );
  }

  return (
    <>
      {message && (
        <div className="mensaje-exito container">
          <p>{message}</p>
        </div>
      )}
      {!message && (
      <form className="product-form container" onSubmit={handleSubmit}>
        <h2>
          {isEdit ? `Editando ${form.nombre}` : "Nuevo producto"}
        </h2>

        <div className="form-group">
          <label htmlFor="nombre">Nombre:</label>
          <input className="search-input" type="text" placeholder="Nombre del producto" id="nombre" name="nombre" value={form.nombre} onChange={handleChange}/>
        </div>

        <div className="form-group">
          <label htmlFor="descripcion">
            Descripción del producto:
          </label>
          <textarea className="search-input" placeholder="Descripción del producto" id="descripcion" name="descripcion" value={form.descripcion} onChange={handleChange}/>
        </div>

        <div className="form-group-3 product-catalog-fields">
          <div>
            <label htmlFor="categoria">Categoría:</label>
            <StyledSelect id="categoria" name="categoria" value={form.categoria} onChange={(value) => handleChange({ target:{ name:"categoria", value } })} options={[{ value:"", label:"Selecciona una categoría" }, { value:"Camiseta", label:"Camiseta" }, { value:"Print", label:"Print" }]} />
          </div>

          {form.categoria === "Print" && (
            <div>
              <label htmlFor="printFinish">Acabado:</label>
              <StyledSelect id="printFinish" name="printFinish" value={form.printFinish} onChange={(value) => handleChange({ target:{ name:"printFinish", value } })} options={[{ value:"mate", label:"Mate" }, { value:"brillo", label:"Brillo (luster)" }]} />
            </div>
          )}

          {form.categoria === "Camiseta" && (
            <div>
              <label htmlFor="printfulSyncProductId">ID Printful</label>
              <input className="search-input" type="text" inputMode="numeric" placeholder="Sin asignar" id="printfulSyncProductId" name="printfulSyncProductId" value={form.printfulSyncProductId} onChange={handleChange}/>
              <small>El ID es obligatorio para guardar y publicar el producto.</small>
            </div>
          )}
        </div>

        {form.categoria !== "Camiseta" && <div className="form-group-3 product-catalog-fields">
          <div>
            <label htmlFor="printfulSyncProductId">ID Printful*</label>
            <input className="search-input" type="text" inputMode="numeric" placeholder="Sin asignar" id="printfulSyncProductId" name="printfulSyncProductId" value={form.printfulSyncProductId} onChange={handleChange}/>
          </div>

          {form.categoria === "Print" && form.printFinish === "mate" && (
            <div>
              <label htmlFor="printfulFramedSyncProductId">ID enmarcado Printful**</label>
              <input className="search-input" type="text" inputMode="numeric" placeholder="Opcional" id="printfulFramedSyncProductId" name="printfulFramedSyncProductId" value={form.printfulFramedSyncProductId} onChange={handleChange}/>
            </div>
          )}
        </div>}

        <div className="product-catalog-notes">
          {form.categoria !== "Camiseta" && <small>* ID del producto de Printful sin marco. Es obligatorio para guardar y publicar el producto.</small>}
          {form.categoria === "Print" && form.printFinish === "mate" && <small>** Debe tener el mismo diseño que el producto base.</small>}
        </div>

        <ImageUploadField id="imagen" label="Imagen de catálogo" value={form.imagen} recommendedSize="1200 × 800 px (3:2)" onUploaded={(imageUrl) => handleImageUploaded("imagen", imageUrl)} />

        <ImageUploadField id="imagenDetalle" label="Imagen de detalle" value={form.imagenDetalle} recommendedSize="1400 × 1400 px (1:1)" onUploaded={(imageUrl) => handleImageUploaded("imagenDetalle", imageUrl)} />

        {error && (
          <div className="mensaje-alerta">
            <p>{error}</p>
          </div>
        )}

        <div className="botonera">
          <button type="submit" className="button-crear" disabled={saving}>{saving ? "Guardando..." : "Guardar producto"}</button>
          <Link className="button-crear" to="/">Cancelar</Link>
        </div>

      </form>)}
    </>
  );
}

export default ProductFormPage;
