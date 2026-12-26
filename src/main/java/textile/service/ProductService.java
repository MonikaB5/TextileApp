package textile.service;

import java.util.HashMap;
import java.util.List;
import java.util.Map;

import textile.dao.ProductDAO;
import textile.entity.Product;

public class ProductService {

    private final ProductDAO dao = new ProductDAO();

    public List<Product> getAll() {
        return dao.getAll();
    }

    public Product getById(int id) {
        if (id <= 0) {
            throw new IllegalArgumentException("Invalid product id");
        }
        Product product = dao.getById(id);
        if (product == null) {
            throw new IllegalArgumentException("Product not found");
        }
        return product;
    }

    public List<Product> searchByName(String name) {
        if (name == null || name.trim().isEmpty()) {
            throw new IllegalArgumentException("Name is required");
        }
        return dao.searchByName(name.trim());
    }

    public List<Product> filterByCategory(String category) {
        if (category == null || category.trim().isEmpty()) {
            throw new IllegalArgumentException("Category is required");
        }
        return dao.filterByCategory(category.trim());
    }

    public List<Product> findByMaxPrice(double maxPrice) {
        if (maxPrice < 0) {
            throw new IllegalArgumentException("Price must be >= 0");
        }
        return dao.findByMaxPrice(maxPrice);
    }

    public Product create(Product product) {
        validate(product);
        return dao.save(product);
    }

    public Product update(int id, Product product) {
        if (id <= 0) {
            throw new IllegalArgumentException("Invalid product id");
        }
        validate(product);
        product.setId(id);
        boolean ok = dao.update(product);
        if (!ok) {
            throw new IllegalArgumentException("Product not found");
        }
        return dao.getById(id);
    }

    public void delete(int id) {
        if (id <= 0) {
            throw new IllegalArgumentException("Invalid product id");
        }
        boolean ok = dao.delete(id);
        if (!ok) {
            throw new IllegalArgumentException("Product not found");
        }
    }

    public Map<String, Object> getStats() {
        Map<String, Object> stats = new HashMap<>();
        stats.put("totalProducts", dao.countProducts());
        stats.put("totalStock", dao.totalStock());
        stats.put("categoryOverview", dao.getCategoryOverview().stream().map(row -> {
            Map<String, Object> m = new HashMap<>();
            m.put("category", row[0]);
            m.put("count", row[1]);
            m.put("stock", row[2]);
            return m;
        }).toList());
        return stats;
    }

    private void validate(Product product) {
        if (product == null) {
            throw new IllegalArgumentException("Product data is required");
        }
        if (product.getName() == null || product.getName().trim().isEmpty()) {
            throw new IllegalArgumentException("Product name is required");
        }
        if (product.getCategory() == null || product.getCategory().trim().isEmpty()) {
            throw new IllegalArgumentException("Category is required");
        }
        if (product.getPrice() < 0) {
            throw new IllegalArgumentException("Price must be >= 0");
        }
        if (product.getQuantity() < 0) {
            throw new IllegalArgumentException("Quantity must be >= 0");
        }
        product.setName(product.getName().trim());
        product.setCategory(product.getCategory().trim());
    }
}
