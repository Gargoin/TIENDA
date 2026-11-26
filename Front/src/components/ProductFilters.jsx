
import SearchBox from "../components/SearchBox";
import StyledSelect from "../components/StyledSelect";

function ProductFilters ({categoriaSeleccionada, sortBy, onCategoryChange, onSortBy, products}) {

    const categorias = ["Todas las categorías", ...new Set (products.map((product) => product.categoria))];

    return (
            <div className="header-section">
                <SearchBox products={products}/>

                <StyledSelect className="product-filter-select" value={categoriaSeleccionada} onChange={onCategoryChange} options={categorias.map((categoria) => ({ value:categoria, label:categoria }))} />

                <StyledSelect className="product-filter-select" value={sortBy} onChange={onSortBy} options={[{ value:"default", label:"Lo más nuevo" }, { value:"az", label:"A-Z" }, { value:"za", label:"Z-A" }, { value:"mas barato", label:"Más barato" }, { value:"mas caro", label:"Más caro" }]} />
            </div>
    )
}

export default ProductFilters;
