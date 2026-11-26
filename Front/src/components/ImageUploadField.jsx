import { useRef, useState } from "react";
import { uploadProductImage } from "../services/productService";

function ImageUploadField({ id, label, value, onUploaded, recommendedSize }) {
  const inputRef = useRef(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");

  const uploadFile = async (file) => {
    if (!file) return;

    setError("");
    setUploading(true);

    try {
      const result = await uploadProductImage(file);
      onUploaded(result.imageUrl);
    } catch (uploadError) {
      setError(uploadError.message || "No se pudo subir la imagen");
    } finally {
      setUploading(false);
    }
  };

  const handleDrop = (event) => {
    event.preventDefault();
    uploadFile(event.dataTransfer.files[0]);
  };

  return (
    <div className="form-group image-upload-field">
      <label htmlFor={id}>{label}:</label>
      <div className="image-upload-content">
        <button
          type="button"
          className="image-dropzone"
          onClick={() => inputRef.current?.click()}
          onDragOver={(event) => event.preventDefault()}
          onDrop={handleDrop}
          disabled={uploading}
        >
          <span>{uploading ? "Subiendo imagen..." : "Arrastra una imagen aquí o pulsa para seleccionarla"}</span>
          <small>Recomendado: {recommendedSize}. JPG, PNG o WebP · máximo 10 MB</small>
        </button>
        {value && <div className="imagen-preview"><img src={value} alt={`Vista previa de ${label}`} /></div>}
      </div>
      <input
        ref={inputRef}
        id={id}
        className="visually-hidden"
        type="file"
        accept="image/jpeg,image/png,image/webp"
        onChange={(event) => uploadFile(event.target.files[0])}
      />
      {error && <p className="upload-error">{error}</p>}
    </div>
  );
}

export default ImageUploadField;
