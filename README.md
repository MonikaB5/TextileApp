# Textile Management App (Hibernate + HQL + Mapping)
https://textile-app-34k8.onrender.com/
## Requirements
- JDK 17+
- Maven 3.8+

## Run
Open a terminal in this folder and execute:

```bash
mvn clean compile exec:java
```

The app uses an embedded H2 database, so MySQL installation or credentials are not required. Database files are created in `data/` and records remain available between runs.

## Features
1. Add textile
2. List all textiles
3. Search by ID
4. Update a textile
5. Delete a textile

## Where Hibernate concepts are used
- **Entity mapping:** `Textile.java` uses `@Entity`, `@Table`, `@Id`, `@GeneratedValue`, and `@Column` to map the Java class and fields to the `textiles` database table.
- **Hibernate configuration:** `HibernateUtil.java` configures the database, registers the annotated entity, and builds a `SessionFactory`.
- **Sessions and transactions:** `TextileDAO.java` opens Hibernate `Session` objects and uses transactions for insert, update, and delete operations.
- **HQL:** `from Textile t`, `from Textile t where t.id = :id`, and `delete from Textile t where t.id = :id` are HQL statements. HQL uses the Java entity name and its properties, not raw table/column names.
- **Layered structure:** Controller -> Service -> DAO -> Hibernate -> H2 database.

## Note
This version uses H2 so it can run immediately without configuring a local MySQL server. To switch to MySQL, replace the H2 dependency and JDBC properties in `HibernateUtil.java` with the MySQL driver, URL, username, password, and MySQL dialect.
