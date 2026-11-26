import Product from "../models/Product.js";
import { createPrintfulClient } from "../services/printful.service.js";

const hasValidPrintfulProductId = (value) => (
  Number.isInteger(Number(value)) && Number(value) > 0
);

const formatOptions = (options) => {
  if (Array.isArray(options)) {
    return options.map((option) => typeof option === "string" ? option : option?.value ?? option?.name).filter(Boolean);
  }
  if (options && typeof options === "object") return Object.values(options).filter(Boolean).map(String);
  return [];
};

const formatVariant = (variant) => ({
  id: variant.id,
  variantId: variant.variant_id,
  name: variant.name,
  price: variant.retail_price,
  currency: variant.currency,
  size: variant.product?.size ?? null,
  color: variant.product?.color ?? null,
  options: formatOptions(variant.options),
});

export const withPrintfulData = async (product, client) => {
  const productData = product.toObject();

  if (!productData.printfulSyncProductId) return productData;

  const [printfulResponse, framedResponse] = await Promise.all([
    client.getProduct(productData.printfulSyncProductId),
    productData.categoria === "Print" && productData.printFinish === "mate" && productData.printfulFramedSyncProductId
      ? client.getProduct(productData.printfulFramedSyncProductId)
      : null,
  ]);
  const syncProduct = printfulResponse.result;
  const variants = syncProduct.sync_variants ?? [];
  const prices = variants
    .map((variant) => Number.parseFloat(variant.retail_price))
    .filter(Number.isFinite);

  return {
    ...productData,
    precio: prices.length ? Math.min(...prices) : productData.precio,
    printful: {
      syncProductId: syncProduct.sync_product.id,
      finish: productData.printFinish ?? null,
      variants: variants.map(formatVariant),
      framed: framedResponse ? {
        syncProductId: framedResponse.result.sync_product.id,
        variants: (framedResponse.result.sync_variants ?? []).map(formatVariant),
      } : null,
    },
  };
};

export const getProducts = async (req, res) => {
  try {
    const { sortBy = "createdAt", order = "asc", categoria } = req.query;
    const filter = { printfulSyncProductId: { $ne: null } };
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 6;
    const skip = (page - 1) * limit;

    if (categoria && categoria !== "Todas las categorías") {
      filter.categoria = categoria;
    }

    const products = await Product.find(filter)
      .select("-__v")
      .sort({ [sortBy]: order === "desc" ? -1 : 1 })
      .skip(skip)
      .limit(limit);

    const printfulClient = createPrintfulClient();
    const storefrontProducts = await Promise.all(
      products.map((product) => withPrintfulData(product, printfulClient)),
    );

    res.json(storefrontProducts);
  } catch (error) {
    res.status(500).json({ message: "Error al obtener los productos" });
  }
};

export const getProductById = async (req, res) => {
  const { id } = req.params;

  try {
    const product = await Product.findById(id);

    if (!product) {
      return res.status(404).json({ message: "Producto no econtrado" });
    }
    if (!product.printfulSyncProductId) return res.json(product);

    const printfulClient = createPrintfulClient();
    res.json(await withPrintfulData(product, printfulClient));
  } catch (error) {
    res.status(500).json({ message: "Error al obtener el producto" });
  }
};

export const createProduct = async (req, res) => {
  try {
    const {
      nombre,
      descripcion,
      categoria,
      imagen,
      imagenDetalle,
    } = req.body;

    if (!nombre || nombre.trim() === "" || nombre.length < 3) {
        return res
        .status(422)
        .json({
          message:
            "El nombre es obligatorio y debe tener al menos 3 caracteres.",
        });
    }

     if (!descripcion || descripcion.trim() === "" || descripcion.trim().length < 30) {
        return res
        .status(422)
        .json({
          message:
            "La descripción es obligatoria y debe tener al menos 30 caracteres.",
        });

     }

    if (
      !nombre ||
      !descripcion ||
      !categoria ||
      !imagen ||
      !imagenDetalle
    ) {
      return res
        .status(422)
        .json({ message: "Todos los campos son obligatorios" });
    }

    if (!hasValidPrintfulProductId(req.body.printfulSyncProductId)) {
      return res.status(422).json({
        message: "El ID de producto de Printful es obligatorio y debe ser un número entero positivo.",
      });
    }

    const product = await Product.create(req.body);

    res.status(201).json(product);
  } catch (error) {
    if (error.name == "validationError") {
      return res.status(422).json({ message: error.message });
    }

    res.status(500).json({ message: "Error al crear el producto" });
  }
};

export const updateProduct = async (req, res) => {
  try {
    const { id } = req.params;

    if (typeof req.body.nombre != "string") {
      return res.status(422).json({ message: "El nombre debe ser un string" });
    }

    const {
      nombre,
      descripcion,
      categoria,
      imagen,
      imagenDetalle,
    } = req.body;

    if (!nombre || nombre.trim() === "" || nombre.length < 3) {
      return res
        .status(422)
        .json({
          message:
            "El nombre es obligatorio y debe tener al menos 3 caracteres.",
        });
    }

    if (!descripcion || descripcion.trim() === "" || descripcion.trim().length < 30) {
        return res
        .status(422)
        .json({
          message:
            "La descripción es obligatoria y debe tener al menos 30 caracteres.",
        });

     }

    if (
      !nombre ||
      !descripcion ||
      !categoria ||
      !imagen ||
      !imagenDetalle
    ) {
      return res
        .status(422)
        .json({ message: "Todos los campos son obligatorios" });
    }

    if (!hasValidPrintfulProductId(req.body.printfulSyncProductId)) {
      return res.status(422).json({
        message: "El ID de producto de Printful es obligatorio y debe ser un número entero positivo.",
      });
    }

    if (typeof req.body.descripcion != "string") {
      return res
        .status(422)
        .json({ message: "La descripción debe ser un string" });
    }

    const product = await Product.findByIdAndUpdate(id, req.body, {
      new: true,
      runValidators: true,
    });

    res.json(product);
  } catch (error) {
    if (error.name == "validationError") {
      return res.status(422).json({ message: error.message });
    }

    res.status(500).json({ message: "Error al actualizar el producto" });
  }
};

export const deleteProduct = async (req, res) => {
  try {
    const { id } = req.params;

    const product = await Product.findByIdAndDelete(id);

    if (!product) {
      return res.status(404).json({ message: "Producto no encontrado" });
    }

    res.json({ message: "Producto borrado" });
  } catch (error) {
    res.status(500).json({ message: "Error al borrar el producto" });
  }
};
