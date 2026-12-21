import Cart from "../models/Cart.js";
import Product from "../models/Product.js";
import { createPrintfulClient } from "../services/printful.service.js";
import { withPrintfulData } from "./product.controller.js";

const isPrintfulProduct = (product) => Boolean(product.printfulSyncProductId);

const getPrintfulSelection = async (product, printfulVariantId) => {
  if (!Number.isInteger(Number(printfulVariantId)) || Number(printfulVariantId) < 1) {
    throw new Error("Selecciona una variante válida de Printful.");
  }

  const printfulProduct = await withPrintfulData(product, createPrintfulClient());
  const collections = [
    { productId: printfulProduct.printful.syncProductId, variants: printfulProduct.printful.variants },
    ...(printfulProduct.printful.framed ? [{
      productId: printfulProduct.printful.framed.syncProductId,
      variants: printfulProduct.printful.framed.variants,
    }] : []),
  ];
  const match = collections
    .map((collection) => ({ ...collection, variant: collection.variants.find((variant) => variant.id === Number(printfulVariantId)) }))
    .find((collection) => collection.variant);

  if (!match) throw new Error("La variante de Printful no pertenece a este producto.");

  const price = Number.parseFloat(match.variant.price);
  if (!Number.isFinite(price)) throw new Error("Printful no ha devuelto un precio válido para la variante.");

  const printfulTalla = product.categoria === "Camiseta"
    ? String(match.variant.size || match.variant.name?.split(" / ").at(-1) || "")
    : "";

  return {
    ...(printfulTalla ? { talla: printfulTalla } : {}),
    printfulVariantId: match.variant.id,
    printfulProductId: match.productId,
    printfulVariantName: match.variant.name,
    printfulOptions: [match.variant.size, match.variant.color, ...(match.variant.options || [])]
      .filter(Boolean)
      .map(String),
    precioUnitario: price,
  };
};


export const getCart = async (req, res) => {
  const userId = req.user.userId;

  try {
    const cart = await Cart.findOne({
      usuario: userId,
    }).populate("items.producto");

    if (!cart) {
      return res.json({ items: [] });
    }

    res.json(cart);
  } catch (error) {
    res.status(500).json({
      message: "Error obteniendo carrito",
    });
  }
};



export const addToCart = async (req, res) => {
  const userId = req.user.userId;

  try {
    const { producto, cantidad, talla, printfulVariantId } = req.body;
    
    const product = await Product.findById(producto);

    if (!product) {
      return res.status(404).json({
        message: "Producto no encontrado",
      });
    }

    const cantidadNormalizada = Math.max(1, Number(cantidad) || 1);
    const printfulSelection = isPrintfulProduct(product)
      ? await getPrintfulSelection(product, printfulVariantId)
      : null;

    if (!isPrintfulProduct(product) && product.stock < cantidadNormalizada) {
      return res.status(400).json({
        message: "No hay stock suficiente",
      });
    }

    if (!isPrintfulProduct(product)) {
      product.stock -= cantidadNormalizada;
      await product.save();
    }

    let cart = await Cart.findOne({usuario: userId,});

    
    if (!cart) {
      cart = await Cart.create({
        usuario: userId,
        items: [],
      });
    }

    
    const tallaSeleccionada = printfulSelection?.talla ?? talla ?? "";
    const itemExistente = cart.items.find((item) =>
      item.producto.toString() === producto
      && String(item.talla || "") === String(tallaSeleccionada)
    );

    if (itemExistente) {
      itemExistente.cantidad += cantidadNormalizada;
    } else {
      cart.items.push({
        producto,
        cantidad: cantidadNormalizada,
        talla: tallaSeleccionada || undefined,
        ...printfulSelection,
      });
    }

    await cart.save();

    res.json(cart);
  } catch (error) {
    
    res.status(500).json({
      message: "Error añadiendo al carrito",
    });
  }
};




export const updateCartItem = async (req, res) => {
  const userId = req.user.userId;

  try {
    const { itemId } = req.params;
    const { cantidad, talla, printfulVariantId } = req.body;

    const cart = await Cart.findOne({
      usuario: userId,
    });

    if (!cart) {
      return res.status(404).json({
        message: "Carrito no encontrado",
      });
    }

    const item = cart.items.id(itemId);

    if (!item) {
      return res.status(404).json({
        message: "Elemento no encontrado",
      });
    }

    const product = await Product.findById(item.producto);

    if (!product) {
      return res.status(404).json({
        message: "Producto no encontrado",
      });
    }

    if (cantidad !== undefined && !isPrintfulProduct(product)) {
      const diferencia = cantidad - item.cantidad;

      if (diferencia > 0) {
        if (product.stock < diferencia) {
          return res.status(400).json({
            message: "No hay stock suficiente",
          });
        }
        product.stock -= diferencia;
      }

      if (diferencia < 0) {
        product.stock += Math.abs(diferencia);
      }

      item.cantidad = cantidad;
      await product.save();
    }

    if (cantidad !== undefined) item.cantidad = cantidad;

    if (talla !== undefined) {
      item.talla = talla;
    }

    if (isPrintfulProduct(product) && printfulVariantId !== undefined) {
      Object.assign(item, await getPrintfulSelection(product, printfulVariantId));
    }

    await cart.save();

    res.json(cart);
  } catch (error) {
   
    res.status(500).json({
      message: "Error actualizando carrito",
    });
  }
};



export const deleteCartItem = async (req, res) => {
  const userId = req.user.userId;

  try {
    const { itemId } = req.params;

    const cart = await Cart.findOne({
      usuario: userId,
    });

    if (!cart) {
      return res.status(404).json({
        message: "Carrito no encontrado",
      });
    }

    const item = cart.items.id(itemId);

    if (!item) {
      return res.status(404).json({
        message: "Elemento no encontrado",
      });
    }

    const product = await Product.findById(item.producto);

    if (product && !isPrintfulProduct(product)) {
      product.stock += item.cantidad;
      await product.save();
    }

    cart.items.pull(itemId);

    await cart.save();

    res.json(cart);
  } catch (error) {
   
    res.status(500).json({
      message: "Error eliminando producto",
    });
  }
};



export const clearCart = async (req, res) => {
  const userId = req.user.userId;

  try {
    const cart = await Cart.findOne({
      usuario: userId,
    });

    if (!cart) {
      return res.json({ items: [] });
    }

    for (const item of cart.items) {
      const product = await Product.findById(item.producto);

      if (product && !isPrintfulProduct(product)) {
        product.stock += item.cantidad;
        await product.save();
      }
    }

    cart.items = [];

    await cart.save();

    res.json(cart);
  } catch (error) {
    res.status(500).json({
      message: "Error vaciando carrito",
    });
  }
};
