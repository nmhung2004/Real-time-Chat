import React, { createContext, useContext, useState, useEffect, useRef } from 'react';
import { getCurrentUser, getAuthToken, isAuthenticated, getAuthConfig } from '../utils/authUtils';
import { userStatusRoute } from '../utils/APIRoutes';
import requestLimiter from '../utils/requestLimiter';

const AuthContext = createContext();

export const useAuth = () => {
    const context = useContext(AuthContext);
    if (!context) {
        throw new Error('useAuth must be used within an AuthProvider');
    }
    return context;
};

export const AuthProvider = ({ children }) => {
    const [user, setUser] = useState(null);
    const [loading, setLoading] = useState(true);
    const [isOnlineStatusSet, setIsOnlineStatusSet] = useState(false);
    const userRef = useRef(user);

    // Update ref when user changes
    useEffect(() => {
        userRef.current = user;
    }, [user]);

    useEffect(() => {
        // Check if user is logged in on app start
        const checkAuth = async () => {
            try {
                if (isAuthenticated()) {
                    const userData = getCurrentUser();
                    setUser(userData);
                    
                    // Set user as online when app loads (only once)
                    if (!isOnlineStatusSet) {
                        setTimeout(async () => {
                            await setUserOnline();
                            setIsOnlineStatusSet(true);
                        }, 2000);
                    }
                }
            } catch (error) {
                console.error('Error checking authentication:', error);
            } finally {
                setLoading(false);
            }
        };

        checkAuth();

        // Set user as offline when they close the browser or navigate away
        const handleBeforeUnload = async () => {
            if (userRef.current) {
                try {
                    await fetch(userStatusRoute, {
                        method: 'PUT',
                        ...getAuthConfig(),
                        body: JSON.stringify({ isOnline: false }),
                        keepalive: true // Ensure request completes even if page unloads
                    });
                } catch (error) {
                    console.error('Error setting user offline:', error);
                }
            }
        };

        window.addEventListener('beforeunload', handleBeforeUnload);

        // Cleanup
        return () => {
            window.removeEventListener('beforeunload', handleBeforeUnload);
        };
    }, []); // Empty dependency array to run only once

    // Set user as online (with request limiting)
    const setUserOnline = async () => {
        if (isOnlineStatusSet) {
            console.log('Online status already set, skipping...');
            return;
        }

        const requestFn = async () => {
            const response = await fetch(userStatusRoute, {
                method: 'PUT',
                ...getAuthConfig(),
                body: JSON.stringify({ isOnline: true }),
                signal: AbortSignal.timeout(5000) // 5 second timeout
            });
            
            if (!response.ok) {
                throw new Error(`HTTP error! status: ${response.status}`);
            }
            
            return response;
        };

        try {
            await requestLimiter.makeRequest(requestFn, 'setUserOnline');
            console.log('User online status set successfully');
        } catch (error) {
            if (error.name === 'AbortError') {
                console.log('Online status request was aborted');
            } else {
                console.error('Error setting user online:', error);
            }
        }
    };

    const login = async (userData, token) => {
        setUser(userData);
        setIsOnlineStatusSet(false); // Reset status for new login
        // Set user as online when they log in
        await setUserOnline();
        setIsOnlineStatusSet(true);
    };

    const logout = () => {
        setUser(null);
    };

    const value = {
        user,
        loading,
        login,
        logout,
        isAuthenticated: !!user
    };

    return (
        <AuthContext.Provider value={value}>
            {children}
        </AuthContext.Provider>
    );
};
