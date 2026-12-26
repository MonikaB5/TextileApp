
package textile.util;

import org.hibernate.SessionFactory;
import org.hibernate.cfg.Configuration;

import textile.entity.Product;

public class HibernateUtil {

    private static final SessionFactory sessionFactory =
            buildSessionFactory();

    private static SessionFactory buildSessionFactory() {

        try {
            Configuration config = new Configuration();

            // MySQL Driver
            config.setProperty(
                "hibernate.connection.driver_class",
                "com.mysql.cj.jdbc.Driver"
            );

            // MySQL Database URL
            config.setProperty(
                "hibernate.connection.url",
                "jdbc:mysql://localhost:3306/textile_db?useSSL=false&allowPublicKeyRetrieval=true&serverTimezone=UTC"
            );

            // MySQL Username
            config.setProperty(
                "hibernate.connection.username",
                "root"
            );

            // Change this to your MySQL password
            config.setProperty(
                "hibernate.connection.password",
                "pass123"
            );

            // Hibernate Dialect
            config.setProperty(
                "hibernate.dialect",
                "org.hibernate.dialect.MySQLDialect"
            );

            // Automatically create/update tables
            config.setProperty(
                "hibernate.hbm2ddl.auto",
                "update"
            );

            config.setProperty(
                "hibernate.show_sql",
                "true"
            );

            config.setProperty(
                "hibernate.format_sql",
                "true"
            );

            // Register Entity
            config.addAnnotatedClass(Product.class);

            return config.buildSessionFactory();

        } catch (Exception e) {
            System.out.println("SessionFactory creation failed!");
            e.printStackTrace();
            throw new ExceptionInInitializerError(e);
        }
    }

    public static SessionFactory getSessionFactory() {
        return sessionFactory;
    }

    public static void shutdown() {
        if (sessionFactory != null && !sessionFactory.isClosed()) {
            sessionFactory.close();
        }
    }
}
