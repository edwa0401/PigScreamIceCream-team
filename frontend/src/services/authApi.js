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
 * This function takes no parameters: the browser sends the login cookie
 * and FastAPI decides whether it is still valid.
 *
 * @returns {Promise<Object|null>} Verified customer details if logged in, or null if logged out.
 * @throws {Error} With a friendly message if the server can't be reached or has a problem.
 */

// SESSION CHECK ENDPOINT
export async function getCurrentCustomer() {
	// TODO (Harshini): document the session-check endpoint and its responses in docs/psic-api.md.
	let response;
	try {
		response = await fetch('/api/auth/me', {
			// sends the login cookie so FastAPI can check if the customer is still logged in
			credentials: 'include',
		});
	} catch {
		// fetch only fails like this when the server can't be reached at all
		throw new Error('Could not reach the server. Please try again later.');
	}

	// 200 means the session is valid, so hand back just the customer's info
	if (response.ok) {
		const data = await response.json();
		return data.customer;
	}

	// 401 means nobody is logged in (or the session expired), which is normal for visitors
	if (response.status === 401) {
		return null;
	}

	// anything else is a problem on the server's side, so don't guess they're logged in
	throw new Error('Could not check your login. Please try again later.');
}


/**
 * Ask FastAPI to end the customer's current login session.
 *
 * This function takes no parameters: the backend identifies the session
 * from the browser's existing authentication information.
 *
 * @returns {Promise<void>} Finishes after FastAPI confirms that logout worked.
 * @throws {Error} With a friendly message if logging out doesn't work.
 */

// LOGOUT ENDPOINT
export async function logoutCustomer() {
	// TODO (Harshini): document the logout endpoint and its responses in docs/psic-api.md.
	let response;
	try {
		response = await fetch('/api/auth/logout', {
			method: 'POST',
			// sends the login cookie so FastAPI can tell the browser to delete it
			credentials: 'include',
		});
	} catch {
		// fetch only fails like this when the server can't be reached at all
		throw new Error('Could not reach the server. Please try again later.');
	}

	// anything other than a 2xx means FastAPI didn't confirm the logout
	if (!response.ok) {
		throw new Error('Log out failed. Please try again later.');
	}
}
