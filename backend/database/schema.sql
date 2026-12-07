--! ATTENTION!!! DESTRUCTIVE COMMAND
-- must be run with psql in the terminal using:
-- sudo -u postgres 


\set ON_ERROR_STOP on

\connect postgres

\echo 'Resetting pigs_scream_ice_cream: existing project data will be deleted.'
DROP DATABASE IF EXISTS pigs_scream_ice_cream;
CREATE DATABASE pigs_scream_ice_cream;

\connect pigs_scream_ice_cream

BEGIN;

-- ============================================================================
-- 2. CUSTOMER INFO
-- One record per customer
-- ============================================================================

CREATE TABLE public.customer_info (
    customer_id INTEGER GENERATED ALWAYS AS IDENTITY,

    -- customer_name is an alias that is only used in a greeting on the website when logged in
    customer_name VARCHAR(50) NOT NULL,
--    first_name VARCHAR(50) NOT NULL,
--    last_name VARCHAR(50) NOT NULL,
    email VARCHAR(150) NOT NULL,
    
    -- optional until actual customer authentication is implemented... hashing... maybe use bcrypt
    password_hash VARCHAR(255),
    registration_date DATE NOT NULL DEFAULT CURRENT_DATE,

    CONSTRAINT pk_customer_info
        PRIMARY KEY (customer_id),

-- added this to replace first and last name; customers will only need a single name which will be used in a greeting, the account is created with a UNIQUE email address
    CONSTRAINT ck_customer_info_customer_name
        CHECK (BTRIM(customer_name) <> ''),

    CONSTRAINT uq_customer_info_email
        UNIQUE (email),

/*  customers will only need a single name which will be used in a greeting, the account is created with a UNIQUE email address
    CONSTRAINT ck_customer_info_first_name
        CHECK (BTRIM(first_name) <> ''),

    CONSTRAINT ck_customer_info_last_name
        CHECK (BTRIM(last_name) <> ''),
*/


    CONSTRAINT ck_customer_info_email
        CHECK (BTRIM(email) <> '')
);

-- Email addresses are unique regardless of capitalization.
CREATE UNIQUE INDEX IF NOT EXISTS uq_customer_info_email_lower
    ON public.customer_info (LOWER(email));


-- ============================================================================
-- 3. CATEGORIES
-- One record per flavor category
-- ============================================================================

CREATE TABLE public.categories (
    category_id INTEGER GENERATED ALWAYS AS IDENTITY,
    category_name VARCHAR(75) NOT NULL,
    category_description VARCHAR(255),
    category_status VARCHAR(20) NOT NULL DEFAULT 'Active',

    CONSTRAINT pk_categories
        PRIMARY KEY (category_id),

    CONSTRAINT uq_categories_category_name
        UNIQUE (category_name),

    CONSTRAINT ck_categories_name
        CHECK (BTRIM(category_name) <> ''),

    CONSTRAINT ck_categories_status
        CHECK (category_status IN ('Active', 'Inactive'))
);


-- ============================================================================
-- 4. FLAVORS
-- One record per ice cream flavor
-- ============================================================================

CREATE TABLE public.flavors (
    flavor_id VARCHAR(10) NOT NULL,
    flavor_name VARCHAR(100) NOT NULL,
    category_id INTEGER NOT NULL,
    description VARCHAR(500),
    serving_size_grams NUMERIC(6,2) NOT NULL DEFAULT 75.00,
    calories NUMERIC(7,2),
    fat_grams NUMERIC(6,2) NOT NULL DEFAULT 0.00,
    sugar_grams NUMERIC(6,2) NOT NULL DEFAULT 0.00,
    -- OPTIONAL: might add these in later if we want to display more data
    /*
    protein_grams NUMERIC(6,2) NOT NULL DEFAULT 0.00,
    total_fat_grams NUMERIC(6,2) NOT NULL DEFAULT 0.00,
    carbohydrates_grams NUMERIC(6,2) NOT NULL DEFAULT 0.00,
    sodium_mg NUMERIC(7,2) NOT NULL DEFAULT 0.00,
    */
    
    -- adding text fields and hard coding the values, opting to NOT use join queries for data
    ingredients VARCHAR(500) NOT NULL DEFAULT '',
    -- adding text fields and hard coding the values, opting to NOT use join queries for data
    allergens VARCHAR(500) NOT NULL DEFAULT '',

    -- image file name only (e.g. '01 Vanilla Dream.png'); the file lives in frontend/src/assets/ice-cream-images
    -- the frontend matches this name to its bundled image; NULL means the frontend shows its fallback icon
    image_filename VARCHAR(255),

    price NUMERIC(8,2) NOT NULL DEFAULT 0.00,
    availability_status VARCHAR(20) NOT NULL DEFAULT 'Available',
    stock_quantity INTEGER NOT NULL DEFAULT 1000,

    CONSTRAINT pk_flavors
        PRIMARY KEY (flavor_id),

    CONSTRAINT uq_flavors_flavor_name
        UNIQUE (flavor_name),

    CONSTRAINT fk_flavors_category
        FOREIGN KEY (category_id)
        REFERENCES public.categories (category_id)
        ON UPDATE CASCADE
        ON DELETE RESTRICT,

    CONSTRAINT ck_flavors_id
        CHECK (BTRIM(flavor_id) <> ''),

    CONSTRAINT ck_flavors_name
        CHECK (BTRIM(flavor_name) <> ''),

    CONSTRAINT ck_flavors_serving_size
        CHECK (serving_size_grams IS NULL OR serving_size_grams > 0),

    CONSTRAINT ck_flavors_calories
        CHECK (calories IS NULL OR calories >= 0),

    CONSTRAINT ck_flavors_fat
        CHECK (fat_grams >= 0),

    CONSTRAINT ck_flavors_sugar
        CHECK (sugar_grams >= 0),

    -- OPTIONAL: these are the matching constraints for the disabled nutrition fields above; uncomment if implemented later
    /*
    CONSTRAINT ck_flavors_protein
        CHECK (protein_grams IS NULL OR protein_grams >= 0),

    CONSTRAINT ck_flavors_total_fat
        CHECK (total_fat_grams IS NULL OR total_fat_grams >= 0),

    CONSTRAINT ck_flavors_carbohydrates
        CHECK (carbohydrates_grams IS NULL OR carbohydrates_grams >= 0),

    CONSTRAINT ck_flavors_sodium
        CHECK (sodium_mg IS NULL OR sodium_mg >= 0),

    */

    CONSTRAINT ck_flavors_image_filename
        CHECK (image_filename IS NULL OR BTRIM(image_filename) <> ''),

    CONSTRAINT ck_flavors_price
        CHECK (price >= 0),

    CONSTRAINT ck_flavors_stock_quantity
        CHECK (stock_quantity >= 0),

    CONSTRAINT ck_flavors_availability
        CHECK (
            availability_status IN (
                'Available',
                'Seasonal'
            )
        )
);


-- ============================================================================
-- 5. INGREDIENTS (DISABLED)
-- ingredient text is stored in public.flavors.ingredients instead as varchar500 text block
-- uncomment this table AND its index below if normalized ingredients are needed
-- ============================================================================

/* OMITTED FOR NOW - decided to hard code items into the flavors table for the 20 ice creams
CREATE TABLE public.ingredients (
    ingredient_id INTEGER GENERATED ALWAYS AS IDENTITY,
    flavor_id VARCHAR(10) NOT NULL,
    ingredient_name VARCHAR(100) NOT NULL,
    ingredient_order INTEGER NOT NULL,
    ingredient_type VARCHAR(50) NOT NULL,
    ingredient_notes VARCHAR(255),

    CONSTRAINT pk_ingredients
        PRIMARY KEY (ingredient_id),

    CONSTRAINT fk_ingredients_flavor
        FOREIGN KEY (flavor_id)
        REFERENCES public.flavors (flavor_id)
        ON UPDATE CASCADE
        ON DELETE CASCADE,

    CONSTRAINT uq_ingredients_flavor_name
        UNIQUE (flavor_id, ingredient_name),

    CONSTRAINT ck_ingredients_name
        CHECK (BTRIM(ingredient_name) <> ''),

    CONSTRAINT ck_ingredients_order
        CHECK (ingredient_order > 0),

    CONSTRAINT ck_ingredients_type
        CHECK (
            ingredient_type IN (
                'Base',
                'Sweetener',
                'Mix-in',
                'Flavoring'
            )
        )
);
*/


-- ============================================================================
-- 6. ALLERGENS (DISABLED)
-- allergen text is stored in public.flavors.allergens instead as varchar500 text block
-- uncomment this table AND its index below if normalized allergens are needed implemented later
-- ============================================================================

/* OMITTED FOR NOW - decided to hard code items into the flavors table for the 20 ice creams

CREATE TABLE public.allergens (
    allergen_id INTEGER GENERATED ALWAYS AS IDENTITY,
    flavor_id VARCHAR(10) NOT NULL,
    allergen_name VARCHAR(75) NOT NULL,
    allergen_status VARCHAR(30) NOT NULL DEFAULT 'Unknown',
    allergen_notes VARCHAR(255),
    verification_status VARCHAR(30) NOT NULL DEFAULT 'Unverified',

    CONSTRAINT pk_allergens
        PRIMARY KEY (allergen_id),

    CONSTRAINT fk_allergens_flavor
        FOREIGN KEY (flavor_id)
        REFERENCES public.flavors (flavor_id)
        ON UPDATE CASCADE
        ON DELETE CASCADE,

    CONSTRAINT uq_allergens_flavor_name
        UNIQUE (flavor_id, allergen_name),

    CONSTRAINT ck_allergens_name
        CHECK (BTRIM(allergen_name) <> ''),

    CONSTRAINT ck_allergens_status
        CHECK (
            allergen_status IN (
                'Contains',
                'May Contain',
                'Unknown'
            )
        ),

    CONSTRAINT ck_allergens_verification
        CHECK (
            verification_status IN (
                'Verified',
                'Unverified'
            )
        )
);

*/


-- ============================================================================
-- 7. ORDERS
-- One record per customer order
-- Product details are stored in ORDER_ITEMS
-- ============================================================================

CREATE TABLE public.orders (
    order_id BIGINT GENERATED ALWAYS AS IDENTITY,
    customer_id INTEGER NOT NULL,
    order_date TIMESTAMP WITH TIME ZONE
        NOT NULL DEFAULT CURRENT_TIMESTAMP,

    -- keeping these 3 optional fields (order_status, payment_status, fulfillment_method) to retain Santos' design if we add a payment system later
    -- setting defaults allow the backend to omit them from INSERT requests without errror.... in theory lol
    order_status VARCHAR(25) NOT NULL DEFAULT 'Pending',
    payment_status VARCHAR(25) NOT NULL DEFAULT 'Pending',
    fulfillment_method VARCHAR(25) NOT NULL DEFAULT 'Pickup',

    CONSTRAINT pk_orders
        PRIMARY KEY (order_id),

    CONSTRAINT fk_orders_customer
        FOREIGN KEY (customer_id)
        REFERENCES public.customer_info (customer_id)
        ON UPDATE CASCADE
        ON DELETE RESTRICT,

    CONSTRAINT ck_orders_status
        CHECK (
            order_status IN (
                'Pending',
                'Completed',
                'Cancelled'
            )
        ),

    CONSTRAINT ck_orders_payment_status
        CHECK (
            payment_status IN (
                'Pending',
                'Paid',
                'Refunded'
            )
        ),

    CONSTRAINT ck_orders_fulfillment_method
        CHECK (
            fulfillment_method IN (
                'Pickup',
                'In-Store'
            )
        )
);


-- ============================================================================
-- 8. ORDER_ITEMS
-- One record per product line within an order
-- An order can contain multiple flavors
-- ============================================================================

CREATE TABLE public.order_items (
    order_item_id BIGINT GENERATED ALWAYS AS IDENTITY,
    order_id BIGINT NOT NULL,
    flavor_id VARCHAR(10) NOT NULL,
    quantity INTEGER NOT NULL,
    unit_price NUMERIC(8,2) NOT NULL DEFAULT 0.00,

    line_total NUMERIC(10,2)
        GENERATED ALWAYS AS (quantity * unit_price) STORED,

    CONSTRAINT pk_order_items
        PRIMARY KEY (order_item_id),

    CONSTRAINT fk_order_items_order
        FOREIGN KEY (order_id)
        REFERENCES public.orders (order_id)
        ON UPDATE CASCADE
        ON DELETE CASCADE,

    CONSTRAINT fk_order_items_flavor
        FOREIGN KEY (flavor_id)
        REFERENCES public.flavors (flavor_id)
        ON UPDATE CASCADE
        ON DELETE RESTRICT,

    CONSTRAINT uq_order_items_order_flavor
        UNIQUE (order_id, flavor_id),

    CONSTRAINT ck_order_items_quantity
        CHECK (quantity > 0),

    CONSTRAINT ck_order_items_unit_price
        CHECK (unit_price >= 0)
);


-- ============================================================================
-- 9. INDEXES
-- Improve performance for foreign-key joins and common lookups
-- ============================================================================

CREATE INDEX ix_flavors_category_id
    ON public.flavors (category_id);


/* OMITTED FOR NOW
-- OPTIONAL: these are the indexes for the two disabled tables above (ingredients and allergens)
-- uncomment if the corresponding table is enabled

CREATE INDEX ix_ingredients_flavor_id
    ON public.ingredients (flavor_id);

CREATE INDEX ix_allergens_flavor_id
    ON public.allergens (flavor_id);

*/


CREATE INDEX ix_orders_customer_id
    ON public.orders (customer_id);

CREATE INDEX ix_orders_order_date
    ON public.orders (order_date);

CREATE INDEX ix_order_items_order_id
    ON public.order_items (order_id);

CREATE INDEX ix_order_items_flavor_id
    ON public.order_items (flavor_id);


-- ============================================================================
-- 10. ORDER TOTALS VIEW (DISABLED)
-- ALL order items are currently free, so an order total view isn't required
-- uncomment this view if totals/reporting are needed later and/or a payment system is implemented
-- ============================================================================

/* OMITTED FOR NOW
CREATE VIEW public.order_totals AS
SELECT
    o.order_id,
    o.customer_id,
    o.order_date,
    o.order_status,
    o.payment_status,
    o.fulfillment_method,

    COALESCE(
        SUM(oi.line_total),
        0.00
    )::NUMERIC(12,2) AS order_total

FROM public.orders AS o

LEFT JOIN public.order_items AS oi
    ON o.order_id = oi.order_id

GROUP BY
    o.order_id,
    o.customer_id,
    o.order_date,
    o.order_status,
    o.payment_status,
    o.fulfillment_method;
*/

COMMIT;
