CREATE DATABASE textile_db;
show databases;
use textile_db;
show tables;
select * FROM products;
INSERT INTO products (name, category, price, quantity)
VALUES
('Cotton Shirt', 'Shirt', 500, 10),
('Denim Jeans', 'Jeans', 800, 6),
('Silk Saree', 'Saree', 1500, 5),
('Linen Shirt', 'Shirt', 700, 12);

SELECT * FROM products WHERE id = 1;
UPDATE products
SET name = 'Premium Cotton Shirt',
    category = 'Shirt',
    price = 650,
    quantity = 15
WHERE id = 1;
DELETE FROM products WHERE id = 1;
SELECT * FROM products WHERE category = 'Jeans';

SELECT * FROM products WHERE price > 500;

SELECT COUNT(*) FROM products;

SELECT SUM(price * quantity) AS total_stock_value
FROM products;

SELECT * FROM products ORDER BY price DESC;