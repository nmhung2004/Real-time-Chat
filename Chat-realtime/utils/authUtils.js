// Authentication utility functions

// Get user from localStorage
export const getCurrentUser = () => {
    try {
        const user = localStorage.getItem('chat-app-user');
        return user ? JSON.parse(user) : null;
    } catch (error) {
        console.error('Error getting user from localStorage:', error);
        return null;
    }
};

// Get token from localStorage
export const getAuthToken = () => {
    return localStorage.getItem('chat-app-token');
};

// Save user data to localStorage
export const saveUserData = (user, token) => {
    try {
        localStorage.setItem('chat-app-user', JSON.stringify(user));
        localStorage.setItem('chat-app-token', token);
        return true;
    } catch (error) {
        console.error('Error saving user data:', error);
        return false;
    }
};

// Clear user data from localStorage
export const clearUserData = () => {
    try {
        localStorage.removeItem('chat-app-user');
        localStorage.removeItem('chat-app-token');
        return true;
    } catch (error) {
        console.error('Error clearing user data:', error);
        return false;
    }
};

// Check if user is authenticated
export const isAuthenticated = () => {
    const user = getCurrentUser();
    const token = getAuthToken();
    return !!(user && token);
};

// Get axios config with auth header
export const getAuthConfig = () => {
    const token = getAuthToken();
    return {
        headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json'
        }
    };
};

// Logout function
export const logout = async () => {
    try {
        const token = getAuthToken();
        if (token) {
            // Call logout API to update user status on server
            const { logoutRoute } = await import('./APIRoutes');
            await fetch(logoutRoute, {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'Content-Type': 'application/json'
                }
            });
        }
    } catch (error) {
        console.error('Error during logout API call:', error);
    } finally {
        // Clear local data regardless of API call success
        clearUserData();
        // Redirect to login page
        window.location.href = '/';
    }
};
