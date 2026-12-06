// Authentication API functions used by the React login/signup form.
// Frontend API requests will use relative `/api/...` URLs.
// FastAPI keeps customers logged in with an HttpOnly cookie, so React never sees the token.
// The header uses `customer_name` to greet the customer.

/**
 * Send the Sign Up form info to FastAPI to create a new account.
 *
 * @param {Object} registration - The signup info collected by AuthUser.jsx.
 * @param {string} registration.customer_name - The customer's name.
 * @param {string} registration.email - The email for their account.
 * @param {string} registration.password - Their chosen password (FastAPI hashes it).
 * @returns {Promise<Object>} The new customer's info: customer_id, customer_name, email.
 * @throws {Error} With a friendly message if signing up doesn't work.
 */

// SIGNUP ENDPOINT
export async function registerCustomer({ customer_name, email, password }) {
	let response;
	try {
		response = await fetch('/api/auth/register', {
			method: 'POST',
			headers: { 'Content-Type': 'application/json' },
			body: JSON.stringify({ customer_name, email, password }),
		});
	} catch {
		// fetch only fails like this when the server can't be reached at all
		throw new Error('Could not reach the server. Please try again later.');
	}

	// 201 means the account was made, so hand back the new customer's info
	if (response.ok) {
		const data = await response.json();
		return data.customer;
	}

	// 409 means someone already signed up with this email
	if (response.status === 409) {
		throw new Error('This email is already registered.');
	}

	// 422 means something in the signup form didn't pass validation
	if (response.status === 422) {
		const body = await response.json().catch(() => null);
		const field = body?.detail?.[0]?.loc?.at(-1);

		const messages = {
			customer_name: 'Please enter a name (50 characters max).',
			email: 'Please enter a valid email address.',
			password: 'Password must be 8 to 128 characters.',
		};

		throw new Error(messages[field] ?? 'Please check your information and try again.');
	}

	throw new Error('Sign up failed. Please try again later.');
}

/**
 * Send the Log In form info to FastAPI to log the customer in.
 *
 * @param {Object} credentials - The login info collected by AuthUser.jsx.
 * @param {string} credentials.email - The email of their account.
 * @param {string} credentials.password - The password they typed (never saved in React).
 * @returns {Promise<Object>} The logged-in customer's info: customer_id, customer_name, email.
 * @throws {Error} With a friendly message if logging in doesn't work.
 */

// LOGIN ENDPOINT
export async function loginCustomer({ email, password }) {
	let response;
	try {
		response = await fetch('/api/auth/login', {
			method: 'POST',
			headers: { 'Content-Type': 'application/json' },
			body: JSON.stringify({ email, password }),
			// lets the browser save the login cookie FastAPI sends back
			credentials: 'include',
		});
	} catch {
		// fetch only fails like this when the server can't be reached at all
		throw new Error('Could not reach the server. Please try again later.');
	}

	// 200 means the login worked, so hand back just the customer's info
	if (response.ok) {
		const data = await response.json();
		return data.customer;
	}

	// 401 means the email or password is wrong (same message for both on purpose)
	if (response.status === 401) {
		throw new Error('Invalid email or password.');
	}

	// 422 means the form info didn't pass FastAPI's checks
	if (response.status === 422) {
		throw new Error('Please enter a valid email address and your password.');
	}

	// anything else is a problem on the server's side
	throw new Error('Log in failed. Please try again later.');
}

/**
 * Ask FastAPI whether this browser still has a valid login session.
 *
 * This function takes no parameters: the browser will send its session
 * information using the approach agreed upon with the backend.
 *
 * @returns {Promise<Object|null>} Verified customer details if logged in, or null if logged out.
 */

// SESSION CHECK ENDPOINT
export async function getCurrentCustomer() {
    // PURPOSE:
    // Find out if a customer is already logged in, such as after refreshing the page.
    //
    // TODO (Harshini):
    // Connect this function to your session-check endpoint using a relative `/api/...` URL.
    // FastAPI should check the browser's session and return the same safe customer
    // information as loginCustomer() when the session is valid.
    // Return null if the customer is not logged in or the session has expired.
    //
    // ERRORS:
    // Treat an unauthenticated/expired session (for example, HTTP 401) as null.
    // For network or server failures, throw an Error; App.jsx will keep the
    // visitor logged out instead of guessing that they have an active session.
    //
    // DOCS:
    // Document the session-check endpoint, success response, and error codes
    // in docs/psic-api.md.

    // Placeholder: nobody can be authenticated until the backend exists.
    return null
}


/**
 * Ask FastAPI to end the customer's current login session.
 *
 * This function takes no parameters: the backend identifies the session
 * from the browser's existing authentication information.
 *
 * @returns {Promise<void>} Finishes after FastAPI confirms that logout worked.
 * @throws {Error} If logout fails; currently always throws because the API is not connected.
 */

// LOGOUT ENDPOINT
export async function logoutCustomer() {
    // PURPOSE:
    // Log the customer out so their current login session can no longer be used.
    //
    // TODO (Harshini):
    // Connect this function to your logout endpoint using a relative `/api/...` URL.
    // Have FastAPI end the active session. Only finish successfully after the
    // backend confirms logout; App.jsx will then clear the customer from React.
    //
    // ERRORS:
    // If logout fails, throw a user-friendly Error instead of reporting success.
    // App.jsx currently keeps the customer state and logs the error to the console.
    //
    // DOCS:
    // Document the logout endpoint, expected response, and error codes
    // in docs/psic-api.md.

    throw new Error('Logging out is not available yet.')
}
