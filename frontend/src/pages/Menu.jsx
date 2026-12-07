import { useCallback, useEffect, useState } from 'react'
import AuthUser from '../components/AuthUser.jsx'
import CategoryNav from '../components/CategoryNav.jsx'
import ItemCard from '../components/ItemCard.jsx'
import ItemDetails from '../components/ItemDetails.jsx'

import { getFlavorImageByName } from '../data/flavorImages.js'
// local placeholder data: used only if the FastAPI /api/flavors request fails
import { ALL_CATEGORIES, categories as placeholderCategories, menuItems } from '../data/menuItems.js'
import { fetchFlavors } from '../services/flavorsApi.js'

// placeholder items still get their real picture when one exists for that flavor name
const placeholderItems = menuItems.map((item) => ({
    ...item,
    image: getFlavorImageByName(item.name) || item.image,
}))

// icons for the category buttons; any category not listed gets the default
const CATEGORY_ICONS = {
    Classic: '⭐',
    Chocolate: '🍫',
    'Chocolate / Mint': '🌿',
    'Chocolate / Toffee': '🍫',
    Caramel: '🍮',
    'Caramel / Mix-in': '🍮',
    Coffee: '☕',
    'Dessert-inspired': '🍰',
    Fruit: '🍓',
    'Mix-in': '🍪',
    Nut: '🥜',
    Sherbet: '🍧',
}
const DEFAULT_CATEGORY_ICON = '🍨'

// build the category buttons from whichever categories the flavors use
function buildCategories(items) {
    const names = [...new Set(items.map((item) => item.category))].sort()
    return [
        { name: ALL_CATEGORIES, icon: '🍦' },
        ...names.map((name) => ({ name, icon: CATEGORY_ICONS[name] || DEFAULT_CATEGORY_ICON })),
    ]
}

const Menu = ({ customer, onLoginSuccess }) => {
    const [selectedCategory, setSelectedCategory] = useState(ALL_CATEGORIES)
    const [selectedItem, setSelectedItem] = useState(null)
    const [isAuthOpen, setIsAuthOpen] = useState(false)
    const [items, setItems] = useState(placeholderItems)
    const [categories, setCategories] = useState(placeholderCategories)

    // load the real flavors (with their pictures) from FastAPI; keep the placeholders if it fails
    useEffect(() => {
        let ignore = false
        fetchFlavors()
            .then((flavors) => {
                if (ignore || flavors.length === 0) return
                setItems(flavors)
                setCategories(buildCategories(flavors))
                setSelectedCategory(ALL_CATEGORIES)
            })
            .catch((error) => {
                console.warn('Using placeholder menu data:', error.message)
            })
        return () => {
            ignore = true
        }
    }, [])

    // filtering happens in the browser; the full flavor list is small
    const visibleItems =
        selectedCategory === ALL_CATEGORIES
            ? items
            : items.filter((item) => item.category === selectedCategory)

    // unauthenticated customers are asked to log in / sign up first.
    // `customer` is only set once the backend has verified a session, so until the
    // auth endpoints exist this always opens AuthUser.
    // eslint-disable-next-line no-unused-vars -- item/quantity are used once the cart API exists
    function handleAddToCart(item, quantity) {
        if (!customer) {
            setIsAuthOpen(true)
            return
        }
        //TODO add `quantity` of `item` to the cart once the cart API exists.
        //TODO Nothing is actually added yet; do not show a success message until it is.
    }

    // useCallback keeps these stable so the modal's Escape listener isn't re-attached every render
    const closeDetails = useCallback(() => setSelectedItem(null), [])
    const closeAuth = useCallback(() => setIsAuthOpen(false), [])

    return (
        <section className="menu-page">
            <div className="page-heading">
                <h1 className="page-title">Our Menu</h1>
                <p className="page-subtitle">Hand-scooped flavors to brighten your day!</p>
            </div>

            <CategoryNav
                categories={categories}
                selectedCategory={selectedCategory}
                onSelectCategory={setSelectedCategory}
            />

            <div className="item-grid">
                {visibleItems.map((item) => (
                    <ItemCard key={item.id} item={item} onSelect={setSelectedItem} onAddToCart={handleAddToCart} />
                ))}
            </div>

            {visibleItems.length === 0 && <p className="empty-message">No flavors in this category yet.</p>}

            {selectedItem && <ItemDetails item={selectedItem} onClose={closeDetails} />}
            {isAuthOpen && <AuthUser onClose={closeAuth} onLoginSuccess={onLoginSuccess} />}
        </section>
    )
}

export default Menu
