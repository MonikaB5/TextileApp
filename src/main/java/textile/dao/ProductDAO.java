package textile.dao;

import java.util.List;

import org.hibernate.Session;
import org.hibernate.Transaction;

import textile.entity.Product;
import textile.util.HibernateUtil;

public class ProductDAO {

    public Product save(Product product) {
        Transaction tx = null;
        try (Session session = HibernateUtil.getSessionFactory().openSession()) {
            tx = session.beginTransaction();
            session.persist(product);
            tx.commit();
            return product;
        } catch (Exception e) {
            if (tx != null && tx.isActive()) {
                tx.rollback();
            }
            throw new RuntimeException("Failed to save product: " + e.getMessage(), e);
        }
    }

    public List<Product> getAll() {
        try (Session session = HibernateUtil.getSessionFactory().openSession()) {
            return session.createQuery("FROM Product p ORDER BY p.id", Product.class).getResultList();
        } catch (Exception e) {
            throw new RuntimeException("Failed to fetch products: " + e.getMessage(), e);
        }
    }

    public Product getById(int id) {
        try (Session session = HibernateUtil.getSessionFactory().openSession()) {
            return session.createQuery("FROM Product p WHERE p.id = :id", Product.class)
                    .setParameter("id", id)
                    .uniqueResult();
        } catch (Exception e) {
            throw new RuntimeException("Failed to fetch product by id: " + e.getMessage(), e);
        }
    }

    public List<Product> searchByName(String name) {
        try (Session session = HibernateUtil.getSessionFactory().openSession()) {
            return session.createQuery(
                    "FROM Product p WHERE lower(p.name) LIKE lower(:name) ORDER BY p.id",
                    Product.class)
                    .setParameter("name", "%" + name + "%")
                    .getResultList();
        } catch (Exception e) {
            throw new RuntimeException("Failed to search products by name: " + e.getMessage(), e);
        }
    }

    public List<Product> filterByCategory(String category) {
        try (Session session = HibernateUtil.getSessionFactory().openSession()) {
            return session.createQuery(
                    "FROM Product p WHERE lower(p.category) = lower(:category) ORDER BY p.id",
                    Product.class)
                    .setParameter("category", category)
                    .getResultList();
        } catch (Exception e) {
            throw new RuntimeException("Failed to filter products by category: " + e.getMessage(), e);
        }
    }

    public List<Product> findByMaxPrice(double maxPrice) {
        try (Session session = HibernateUtil.getSessionFactory().openSession()) {
            return session.createQuery(
                    "FROM Product p WHERE p.price <= :maxPrice ORDER BY p.price",
                    Product.class)
                    .setParameter("maxPrice", maxPrice)
                    .getResultList();
        } catch (Exception e) {
            throw new RuntimeException("Failed to find products by price: " + e.getMessage(), e);
        }
    }

    public List<Object[]> getCategoryOverview() {
        try (Session session = HibernateUtil.getSessionFactory().openSession()) {
            return session.createQuery(
                    "SELECT p.category, COUNT(p), SUM(p.quantity) FROM Product p GROUP BY p.category ORDER BY p.category",
                    Object[].class)
                    .getResultList();
        } catch (Exception e) {
            throw new RuntimeException("Failed to fetch category overview: " + e.getMessage(), e);
        }
    }

    public long countProducts() {
        try (Session session = HibernateUtil.getSessionFactory().openSession()) {
            Long count = session.createQuery("SELECT COUNT(p) FROM Product p", Long.class).uniqueResult();
            return count == null ? 0 : count;
        } catch (Exception e) {
            throw new RuntimeException("Failed to count products: " + e.getMessage(), e);
        }
    }

    public long totalStock() {
        try (Session session = HibernateUtil.getSessionFactory().openSession()) {
            Long total = session.createQuery("SELECT COALESCE(SUM(p.quantity), 0) FROM Product p", Long.class).uniqueResult();
            return total == null ? 0 : total;
        } catch (Exception e) {
            throw new RuntimeException("Failed to calculate total stock: " + e.getMessage(), e);
        }
    }

    public boolean update(Product product) {
        Transaction tx = null;
        try (Session session = HibernateUtil.getSessionFactory().openSession()) {
            tx = session.beginTransaction();
            Product existing = session.get(Product.class, product.getId());
            if (existing == null) {
                tx.commit();
                return false;
            }
            existing.setName(product.getName());
            existing.setCategory(product.getCategory());
            existing.setPrice(product.getPrice());
            existing.setQuantity(product.getQuantity());
            tx.commit();
            return true;
        } catch (Exception e) {
            if (tx != null && tx.isActive()) {
                tx.rollback();
            }
            throw new RuntimeException("Failed to update product: " + e.getMessage(), e);
        }
    }

    public boolean delete(int id) {
        Transaction tx = null;
        try (Session session = HibernateUtil.getSessionFactory().openSession()) {
            tx = session.beginTransaction();
            int result = session.createMutationQuery("DELETE FROM Product p WHERE p.id = :id")
                    .setParameter("id", id)
                    .executeUpdate();
            tx.commit();
            return result > 0;
        } catch (Exception e) {
            if (tx != null && tx.isActive()) {
                tx.rollback();
            }
            throw new RuntimeException("Failed to delete product: " + e.getMessage(), e);
        }
    }
}
