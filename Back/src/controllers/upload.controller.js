export const uploadProductImage = (req, res) => {
  if (!req.file) {
    return res.status(400).json({ message: "Debes seleccionar una imagen válida" });
  }

  return res.status(201).json({
    imageUrl: `/imgs/${req.file.filename}`,
  });
};
