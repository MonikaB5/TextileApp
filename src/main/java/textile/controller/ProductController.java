package textile.controller;

import java.util.Map;

import io.javalin.Javalin;
import io.javalin.http.Context;
import textile.entity.Product;
import textile.service.ProductService;

public class ProductController {

    private final ProductService service = new ProductService();

    public void registerRoutes(Javalin app) {
        app.get("/api/health", ctx -> ctx.json(Map.of("status", "ok")));

        app.get("/api/products", this::getProducts);
        app.get("/api/products/stats", this::getStats);
        app.get("/api/products/search", this::searchByName);
        app.get("/api/products/filter", this::filterByCategory);
        app.get("/api/products/price", this::findByPrice);
        app.get("/api/products/{id}", this::getById);
        app.post("/api/products", this::create);
        app.put("/api/products/{id}", this::update);
        app.delete("/api/products/{id}", this::delete);
    }

    private void getProducts(Context ctx) {
        ctx.json(service.getAll());
    }

    private void getStats(Context ctx) {
        ctx.json(service.getStats());
    }

    private void getById(Context ctx) {
        int id = parseId(ctx);
        ctx.json(service.getById(id));
    }

    private void searchByName(Context ctx) {
        String name = ctx.queryParam("name");
        ctx.json(service.searchByName(name));
    }

    private void filterByCategory(Context ctx) {
        String category = ctx.queryParam("category");
        ctx.json(service.filterByCategory(category));
    }

    private void findByPrice(Context ctx) {
        String max = ctx.queryParam("max");
        if (max == null || max.isBlank()) {
            throw new IllegalArgumentException("max price is required");
        }
        double maxPrice;
        try {
            maxPrice = Double.parseDouble(max.trim());
        } catch (NumberFormatException e) {
            throw new IllegalArgumentException("Invalid max price");
        }
        ctx.json(service.findByMaxPrice(maxPrice));
    }

    private void create(Context ctx) {
        Product product = ctx.bodyAsClass(Product.class);
        Product saved = service.create(product);
        ctx.status(201).json(saved);
    }

    private void update(Context ctx) {
        int id = parseId(ctx);
        Product product = ctx.bodyAsClass(Product.class);
        ctx.json(service.update(id, product));
    }

    private void delete(Context ctx) {
        int id = parseId(ctx);
        service.delete(id);
        ctx.json(Map.of("message", "Product deleted successfully"));
    }

    private int parseId(Context ctx) {
        try {
            return Integer.parseInt(ctx.pathParam("id"));
        } catch (NumberFormatException e) {
            throw new IllegalArgumentException("Invalid product id");
        }
    }
}
