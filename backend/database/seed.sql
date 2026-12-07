-- PSIC starting data: inserts only missing categories and flavors
-- safe to rerun: ON CONFLICT DO NOTHING preserves existing rows and inventory without overwriting it
-- run with psql after schema.sql using:
-- sudo -u postgres psql -d postgres -v ON_ERROR_STOP=1 < backend/database/seed.sql
\set ON_ERROR_STOP on
\connect pigs_scream_ice_cream

BEGIN;

INSERT INTO public.categories (category_name)
VALUES
    ('Caramel'),
    ('Caramel / Mix-in'),
    ('Chocolate'),
    ('Chocolate / Mint'),
    ('Chocolate / Toffee'),
    ('Classic'),
    ('Coffee'),
    ('Dessert-inspired'),
    ('Fruit'),
    ('Mix-in'),
    ('Nut'),
    ('Sherbet') 
ON CONFLICT (category_name) DO NOTHING;

INSERT INTO public.flavors (
    flavor_id, flavor_name, category_id, description, calories,
    fat_grams, sugar_grams, ingredients, allergens, availability_status,
    image_filename
)
SELECT
    src.flavor_id,
    src.flavor_name,
    c.category_id,
    src.description,
    src.calories,
    src.fat_grams,
    src.sugar_grams,
    src.ingredients,
    src.allergens,
    src.availability_status,
    src.image_filename
FROM (
    VALUES
    ('PS-001', 'Vanilla Dream', 'Classic', 'Creamy classic vanilla with a smooth finish.', 210, 11.00, 19.00, 'Vanilla bean, cream, milk, sugar', 'Milk; possible egg depending on recipe', 'Available', '01 Vanilla Dream.png'),
    ('PS-002', 'Chocolate Bliss', 'Chocolate', 'Rich chocolate indulgence with a deep cocoa finish.', 230, 12.00, 21.00, 'Cocoa, cream, milk, sugar', 'Milk; possible soy', 'Available', '02 Chocolate Bliss.png'),
    ('PS-003', 'Strawberry Delight', 'Fruit', 'Sweet strawberry flavor with bright berry notes.', 200, 10.00, 20.00, 'Strawberries, cream, milk, sugar', 'Milk', 'Available', '03 Strawberry Delight.png'),
    ('PS-004', 'Cookies & Cream', 'Mix-in', 'Creamy vanilla folded with chocolate cookie pieces.', 220, 12.00, 21.00, 'Cream, milk, sugar, chocolate cookies', 'Milk, wheat; possible soy', 'Available', '04 Cookies and Cream.png'),
    ('PS-005', 'Mint Chocolate Chip', 'Chocolate / Mint', 'Cool mint ice cream with crisp chocolate chips.', 210, 11.00, 20.00, 'Cream, milk, sugar, mint flavor, chocolate', 'Milk; possible soy', 'Available', '05 Mint Chocolate Chip.png'),
    ('PS-006', 'Cookie Dough Dream', 'Mix-in', 'Vanilla ice cream with chocolate chip cookie dough bites.', 230, 13.00, 22.00, 'Cream, milk, sugar, cookie dough, chocolate chips', 'Milk, wheat, soy; possible egg', 'Available', '06 Cookie Dough Dream.png'),
    ('PS-007', 'Salted Caramel Swirl', 'Caramel', 'Silky caramel ribbons balanced with sea salt.', 240, 13.00, 24.00, 'Cream, milk, sugar, caramel, sea salt', 'Milk; possible soy', 'Available', '07 Salted Caramel Swirl.png'),
    ('PS-008', 'Birthday Cake', 'Dessert-inspired', 'Cake-batter-inspired ice cream with colorful sprinkles.', 230, 12.00, 23.00, 'Cream, milk, sugar, cake flavor, sprinkles', 'Milk, wheat; possible soy and egg', 'Seasonal', '08 Birthday Cake.png'),
    ('PS-009', 'Rainbow Sherbet', 'Sherbet', 'Refreshing fruit blend with orange, raspberry, and lime notes.', 180, 2.00, 28.00, 'Fruit flavors, sugar, water; dairy may be present', 'Check recipe; may contain milk', 'Available', '09 Rainbow Sherbet.png'),
    ('PS-010', 'Black Cherry', 'Fruit', 'Bold cherry flavor with sweet-tart fruit notes.', 190, 9.00, 22.00, 'Cherries, cream, milk, sugar', 'Milk', 'Seasonal', '10 Black Cherry.png'),
    ('PS-011', 'Butter Pecan', 'Nut', 'Buttery ice cream with roasted pecan pieces.', 220, 14.00, 18.00, 'Cream, milk, sugar, pecans, butter', 'Milk, tree nuts (pecan)', 'Available', '11 Butter Pecan.png'),
    ('PS-012', 'Moose Tracks', 'Mix-in', 'Vanilla ice cream with fudge ribbons and peanut butter cups.', 250, 14.00, 24.00, 'Cream, milk, sugar, fudge, peanut butter cups', 'Milk, peanuts; possible soy and wheat', 'Available', '12 Moose Tracks.png'),
    ('PS-013', 'Coffee Crunch', 'Coffee', 'Coffee ice cream with crunchy chocolate pieces.', 230, 13.00, 21.00, 'Cream, milk, sugar, coffee, chocolate', 'Milk; possible soy', 'Available', '13 Coffee Crunch.png'),
    ('PS-014', 'Toffee Fudge', 'Chocolate / Toffee', 'Creamy vanilla with buttery toffee and fudge pieces.', 240, 14.00, 23.00, 'Cream, milk, sugar, toffee, fudge', 'Milk; possible wheat, soy, tree nuts', 'Available', '14 Toffee Fudge.png'),
    ('PS-015', 'Caramel Cookie', 'Caramel / Mix-in', 'Caramel ice cream with crunchy cookie pieces.', 235, 13.00, 23.00, 'Cream, milk, sugar, caramel, cookies', 'Milk, wheat; possible soy', 'Available', '15 Caramel Cookie.png'),
    ('PS-016', 'Tropical Dream', 'Fruit', 'Mango and pineapple-inspired creamy blend.', 200, 9.00, 23.00, 'Mango, pineapple, cream, milk, sugar', 'Milk', 'Seasonal', '16 Tropical Dream.png'),
    ('PS-017', 'Blueberry Cheesecake', 'Dessert-inspired', 'Cheesecake-inspired ice cream with blueberry swirls.', 220, 12.00, 21.00, 'Cream, milk, cream cheese, sugar, blueberries, cookie crumb', 'Milk, wheat; possible soy', 'Available', '17 Blueberry Cheesecake.png'),
    ('PS-018', 'Pistachio Paradise', 'Nut', 'Roasted pistachio flavor in a creamy, nutty base.', 230, 13.00, 20.00, 'Cream, milk, sugar, pistachios', 'Milk, tree nuts (pistachio)', 'Available', '18 Pistachio Paradise.png'),
    ('PS-019', 'Chocolate Mint', 'Chocolate / Mint', 'Rich chocolate ice cream with a refreshing mint twist.', 225, 12.00, 22.00, 'Cream, milk, sugar, cocoa, mint flavor', 'Milk; possible soy', 'Available', '19 Chocolate Mint.png'),
    ('PS-020', 'Strawberry Cheesecake', 'Dessert-inspired', 'Strawberry ice cream with cheesecake-style chunks.', 225, 12.00, 22.00, 'Cream, milk, cream cheese, strawberries, sugar, cookie pieces', 'Milk, wheat; possible soy', 'Available', '20 Strawberry Cheesecake.png')
) AS src (
    flavor_id, flavor_name, category_name, description,
    calories, fat_grams, sugar_grams, ingredients, allergens, availability_status,
    image_filename
)
JOIN public.categories AS c ON c.category_name = src.category_name
WHERE TRUE
ON CONFLICT (flavor_id) DO NOTHING;

-- ============================================================================
-- TESTUSER  + 2 SAMPLE ORDERS
-- these are just for testing our customer and order tables
-- login isn't implemented yet, so this account cannot log in through the app
-- Test name: testuser | Test password: password123!
-- the password is saved as a bcrypt hash, not plain text; which is what we will use to store passwords
-- ============================================================================

INSERT INTO public.customer_info (customer_name, email, password_hash)
VALUES ('testuser', 'testuser@example.com', '$2b$12$kHCD2YQAZkZxXSRd3TtZmOyi88xBoC44aejx.vLGJJNBd8kcbs3uq')
ON CONFLICT DO NOTHING;

-- only adds the example orders if testuser has no orders yet
-- this prevents duplicate orders if we run seed.sql again
DO $$
DECLARE
    test_customer_id INTEGER;
    new_order_id BIGINT;
BEGIN
    SELECT customer_id INTO test_customer_id
    FROM public.customer_info
    WHERE LOWER(email) = 'testuser@example.com';

    IF test_customer_id IS NOT NULL AND NOT EXISTS (
        SELECT 1 FROM public.orders
        WHERE customer_id = test_customer_id
    ) THEN
        -- Order 1: one scoop of Vanilla Dream
        INSERT INTO public.orders (customer_id, order_date)
        VALUES (test_customer_id, CURRENT_TIMESTAMP - INTERVAL '2 days')
        RETURNING order_id INTO new_order_id;

        INSERT INTO public.order_items (order_id, flavor_id, quantity)
        VALUES (new_order_id, 'PS-001', 1);

        -- Order 2: two different flavors, three scoops total
        INSERT INTO public.orders (customer_id, order_date)
        VALUES (test_customer_id, CURRENT_TIMESTAMP - INTERVAL '1 day')
        RETURNING order_id INTO new_order_id;

        INSERT INTO public.order_items (order_id, flavor_id, quantity)
        VALUES
            (new_order_id, 'PS-002', 2),
            (new_order_id, 'PS-003', 1);
    END IF;
END $$;

COMMIT;