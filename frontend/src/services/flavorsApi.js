// Flavor API functions used by the Menu page.
// Uses a relative `/api/...` URL, like authApi.js.

import { getFlavorImage } from '../data/flavorImages.js'

// "Milk, wheat; possible soy" -> ['Milk', 'wheat', 'possible soy']
function splitAllergens(allergens) {
    if (!allergens) return []
    return allergens
        .split(/[;,]/)
        .map((part) => part.trim())
        .filter(Boolean)
}

// turn one database row into the shape ItemCard and ItemDetails expect
function toMenuItem(flavor) {
    return {
        id: flavor.flavor_id,
        name: flavor.flavor_name,
        category: flavor.category_name,
        image: getFlavorImage(flavor.image_filename),
        description: flavor.description,
        calories: flavor.calories ?? '—',
        allergens: splitAllergens(flavor.allergens),
        servingSize: flavor.serving_size_grams ? `${flavor.serving_size_grams} g` : '—',
        availability: flavor.availability_status,
    }
}

/**
 * Load every flavor from FastAPI: GET /api/flavors.
 *
 * @returns {Promise<Object[]>} Menu items ready for ItemCard/ItemDetails.
 * @throws {Error} If the request fails, so Menu.jsx can keep its local placeholder data.
 */
export async function fetchFlavors() {
    const response = await fetch('/api/flavors')
    if (!response.ok) {
        throw new Error(`Could not load flavors (status ${response.status}).`)
    }
    const flavors = await response.json()
    return flavors.map(toMenuItem)
}
