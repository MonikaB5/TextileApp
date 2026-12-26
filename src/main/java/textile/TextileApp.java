package textile;

import java.util.Map;

import io.javalin.Javalin;
import io.javalin.http.staticfiles.Location;
import textile.controller.ProductController;
import textile.util.HibernateUtil;

public class TextileApp {

    public static void main(String[] args) {
        int port = 7070;
        String portEnv = System.getenv("PORT");
        if (portEnv != null && !portEnv.isBlank()) {
            try {
                port = Integer.parseInt(portEnv.trim());
            } catch (NumberFormatException ignored) {
                port = 7070;
            }
        }

        ProductController controller = new ProductController();

        Javalin app = Javalin.create(config -> {
            config.http.defaultContentType = "application/json";
            config.staticFiles.add(staticFiles -> {
                staticFiles.hostedPath = "/";
                staticFiles.directory = "/public";
                staticFiles.location = Location.CLASSPATH;
            });
        });

        app.exception(IllegalArgumentException.class, (e, ctx) -> {
            ctx.status(400).json(Map.of("error", e.getMessage()));
        });

        app.exception(Exception.class, (e, ctx) -> {
            e.printStackTrace();
            String message = e.getMessage() == null ? "Internal server error" : e.getMessage();
            ctx.status(500).json(Map.of("error", message));
        });

        controller.registerRoutes(app);

        app.events(event -> event.serverStopping(HibernateUtil::shutdown));
        Runtime.getRuntime().addShutdownHook(new Thread(() -> {
            try {
                HibernateUtil.shutdown();
            } catch (Exception ignored) {
            }
        }));

        app.start(port);
        System.out.println("Textile Management System running at http://localhost:" + port);
    }
}
