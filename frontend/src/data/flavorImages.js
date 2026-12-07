// Flavor pictures bundled with the site.
// The database stores only the file name (flavors.image_filename, e.g. '01 Vanilla Dream.png');
// this file turns that name into the real image URL that Vite builds.

// eager + default import gives a plain { path: url } object at build time.
const imageModules = import.meta.glob('../assets/ice-cream-images/*.{png,jpg,jpeg,webp}', {
    eager: true,
    import: 'default',
})

// { '01 Vanilla Dream.png': '/assets/01 Vanilla Dream-abc123.png', ... }
const imagesByFilename = Object.fromEntries(
    Object.entries(imageModules).map(([path, url]) => [path.split('/').pop(), url])
)

// '01 Vanilla Dream.png' -> 'vanilla dream'; used to match local placeholder items by name
function normalizeName(name) {
    return name
        .replace(/^\d+\s*/, '')
        .replace(/\.[^.]+$/, '')
        .replace(/&/g, 'and')
        .toLowerCase()
        .trim()
}

const imagesByFlavorName = Object.fromEntries(
    Object.entries(imagesByFilename).map(([filename, url]) => [normalizeName(filename), url])
)

/**
 * Look up a flavor's picture by the file name stored in the database.
 * @param {string|null} filename
 * @returns {string|null} The image URL, or null so the card shows its fallback icon.
 */
export function getFlavorImage(filename) {
    return (filename && imagesByFilename[filename]) || null
}

/**
 * Look up a flavor's picture by its name (e.g. 'Cookies & Cream').
 * @param {string} flavorName
 * @returns {string|null}
 */
export function getFlavorImageByName(flavorName) {
    return imagesByFlavorName[normalizeName(flavorName)] || null
}
