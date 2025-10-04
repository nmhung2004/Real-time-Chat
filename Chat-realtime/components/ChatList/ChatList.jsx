import React, { useState, useEffect } from 'react'
import assets from './../../assets/assets';
import { useNavigate } from 'react-router-dom';
import { logout } from '../../utils/authUtils';
import { useAuth } from '../../context/AuthContext';
import { useSocket } from '../../context/SocketContext';
import { usersRoute, userSearchRoute } from '../../utils/APIRoutes';
import { getAuthConfig } from '../../utils/authUtils';
import requestLimiter from '../../utils/requestLimiter';


const ChatList = ({ onUserSelect, selectedUser }) => {
    const { user } = useAuth();
    const { socket } = useSocket();
    const navigate = useNavigate();
    
    const [users, setUsers] = useState([]);
    const [loading, setLoading] = useState(true);
    const [initialLoad, setInitialLoad] = useState(true);
    const [loadingTimeout, setLoadingTimeout] = useState(null);
    const [searchTerm, setSearchTerm] = useState('');
    const [searchResults, setSearchResults] = useState([]);
    const [isRequestInProgress, setIsRequestInProgress] = useState(false);
    const [searchTimeout, setSearchTimeout] = useState(null);
    const [retryCount, setRetryCount] = useState(0);
    const [requestStatus, setRequestStatus] = useState(null);

    const handleEditProfile = () => {
        navigate('/profile');
    }

    const handleLogout = () => {
        logout();
    }


    // Search users
    const searchUsers = async (query) => {
        if (query.trim().length < 2) {
            setSearchResults([]);
            return;
        }

        if (isRequestInProgress) {
            console.log('Search request already in progress, skipping...');
            return;
        }

        const requestFn = async () => {
            const response = await fetch(`${userSearchRoute}?q=${encodeURIComponent(query)}`, {
                ...getAuthConfig(),
                signal: AbortSignal.timeout(5000) // 5 second timeout for search
            });
            
            if (!response.ok) {
                throw new Error(`HTTP error! status: ${response.status}`);
            }
            
            return response.json();
        };

        try {
            setIsRequestInProgress(true);
            
            const data = await requestLimiter.makeRequest(requestFn, 'searchUsers');
            
            if (data && data.success) {
                // Sort search results to show online users at the top
                const sortedResults = data.data.users.sort((a, b) => {
                    if (a.isOnline && !b.isOnline) return -1;
                    if (!a.isOnline && b.isOnline) return 1;
                    const nameA = (a.profile?.fullName || a.username || '').toLowerCase();
                    const nameB = (b.profile?.fullName || b.username || '').toLowerCase();
                    return nameA.localeCompare(nameB);
                });
                setSearchResults(sortedResults);
            }
        } catch (error) {
            if (error.name === 'AbortError') {
                console.log('Search request was aborted');
            } else {
                console.error('Error searching users:', error);
            }
        } finally {
            setIsRequestInProgress(false);
        }
    };

    // Handle search input change with debouncing
    const handleSearchChange = (e) => {
        const value = e.target.value;
        setSearchTerm(value);
        
        // Clear existing timeout
        if (searchTimeout) {
            clearTimeout(searchTimeout);
        }
        
        if (value.trim()) {
            // Debounce search by 500ms
            const timeout = setTimeout(() => {
                searchUsers(value);
            }, 500);
            setSearchTimeout(timeout);
        } else {
            setSearchResults([]);
        }
    };

    // Load users on component mount
    useEffect(() => {
        const loadUsers = async () => {
            if (isRequestInProgress) {
                console.log('Request already in progress, skipping...');
                return;
            }

            const requestFn = async () => {
                const response = await fetch(usersRoute, {
                    ...getAuthConfig(),
                    signal: AbortSignal.timeout(10000) // 10 second timeout
                });
                
                if (!response.ok) {
                    throw new Error(`HTTP error! status: ${response.status}`);
                }
                
                return response.json();
            };

            try {
                setIsRequestInProgress(true);
                // Only show loading for initial load or if not already loading
                if (initialLoad || !loading) {
                    setLoading(true);
                }
                
                const data = await requestLimiter.makeRequest(requestFn, 'fetchUsers');
                
                // Update request status for debugging
                setRequestStatus(requestLimiter.getStatus());
                
                if (data && data.success) {
                    console.log('Received users:', data.data.users);
                    console.log('Current user:', user);
                    console.log('Users count:', data.data.users.length);
                    
                    // Double-check that current user is not in the list
                    const currentUserInList = data.data.users.find(u => u._id === user?._id);
                    if (currentUserInList) {
                        console.warn('⚠️ Current user found in user list! This should not happen.');
                    }
                    
                    // Debug online status
                    data.data.users.forEach(u => {
                        console.log(`User ${u.username}: isOnline=${u.isOnline}, lastSeen=${u.lastSeen}`);
                    });
                    
                    // Sort users to show online users at the top
                    const sortedUsers = data.data.users.sort((a, b) => {
                        if (a.isOnline && !b.isOnline) return -1;
                        if (!a.isOnline && b.isOnline) return 1;
                        const nameA = (a.profile?.fullName || a.username || '').toLowerCase();
                        const nameB = (b.profile?.fullName || b.username || '').toLowerCase();
                        return nameA.localeCompare(nameB);
                    });
                    
                    setUsers(sortedUsers);
                    setInitialLoad(false);
                }
            } catch (error) {
                if (error.name === 'AbortError') {
                    console.log('Request was aborted');
                } else {
                    console.error('Error fetching users:', error);
                    // Retry once after 5 seconds if not too many retries
                    if (retryCount < 1) {
                        setTimeout(() => {
                            setRetryCount(prev => prev + 1);
                            loadUsers();
                        }, 5000);
                    }
                }
            } finally {
                // Debounce loading state changes
                if (loadingTimeout) {
                    clearTimeout(loadingTimeout);
                }
                
                const timeout = setTimeout(() => {
                    setLoading(false);
                }, 100); // Small delay to prevent rapid switching
                
                setLoadingTimeout(timeout);
                setIsRequestInProgress(false);
            }
        };

        loadUsers();
        
        // Refresh user list every 5 minutes to update online status
        const interval = setInterval(loadUsers, 300000);
        
        return () => {
            clearInterval(interval);
        };
    }, [user]);

    // Socket.IO event listeners for real-time online status updates
    useEffect(() => {
        if (!socket) return;

        // Listen for user online status changes
        const handleUserOnlineStatus = (data) => {
            console.log('User online status update:', data);
            
            // Update users list with new online status
            setUsers(prevUsers => {
                const updatedUsers = prevUsers.map(userItem => 
                    userItem._id === data.userId 
                        ? { ...userItem, isOnline: data.isOnline, lastSeen: data.lastSeen }
                        : userItem
                );
                
                // Sort users to show online users at the top
                return updatedUsers.sort((a, b) => {
                    if (a.isOnline && !b.isOnline) return -1;
                    if (!a.isOnline && b.isOnline) return 1;
                    const nameA = (a.profile?.fullName || a.username || '').toLowerCase();
                    const nameB = (b.profile?.fullName || b.username || '').toLowerCase();
                    return nameA.localeCompare(nameB);
                });
            });

            // Also update search results if they exist
            setSearchResults(prevResults => {
                const updatedResults = prevResults.map(userItem => 
                    userItem._id === data.userId 
                        ? { ...userItem, isOnline: data.isOnline, lastSeen: data.lastSeen }
                        : userItem
                );
                
                // Sort search results too
                return updatedResults.sort((a, b) => {
                    if (a.isOnline && !b.isOnline) return -1;
                    if (!a.isOnline && b.isOnline) return 1;
                    const nameA = (a.profile?.fullName || a.username || '').toLowerCase();
                    const nameB = (b.profile?.fullName || b.username || '').toLowerCase();
                    return nameA.localeCompare(nameB);
                });
            });
        };

        // Listen for user connection/disconnection events
        const handleUserConnected = (data) => {
            console.log('User connected:', data);
            handleUserOnlineStatus({ userId: data.userId, isOnline: true });
        };

        const handleUserDisconnected = (data) => {
            console.log('User disconnected:', data);
            handleUserOnlineStatus({ userId: data.userId, isOnline: false, lastSeen: new Date() });
        };

        // Register event listeners
        socket.on('user-online-status', handleUserOnlineStatus);
        socket.on('user-connected', handleUserConnected);
        socket.on('user-disconnected', handleUserDisconnected);

        // Cleanup event listeners
        return () => {
            socket.off('user-online-status', handleUserOnlineStatus);
            socket.off('user-connected', handleUserConnected);
            socket.off('user-disconnected', handleUserDisconnected);
        };
    }, [socket]);

    // Cleanup timeouts on unmount
    useEffect(() => {
        return () => {
            if (searchTimeout) {
                clearTimeout(searchTimeout);
            }
            if (loadingTimeout) {
                clearTimeout(loadingTimeout);
            }
        };
    }, []);

    // Sort users to show online users at the top
    const sortUsers = (userList) => {
        return [...userList].sort((a, b) => {
            // Online users first
            if (a.isOnline && !b.isOnline) return -1;
            if (!a.isOnline && b.isOnline) return 1;
            
            // If both online or both offline, sort alphabetically by username
            const nameA = (a.profile?.fullName || a.username || '').toLowerCase();
            const nameB = (b.profile?.fullName || b.username || '').toLowerCase();
            return nameA.localeCompare(nameB);
        });
    };

    // Get display users (search results or all users) and sort them
    const displayUsers = sortUsers(searchTerm.trim() ? searchResults : users);

    return (
        <div className='bg-blue-300 container w-1/4 border-r h-full m-2'>
            <div className='bg-blue-500 block mb-2'>
                <div className='flex justify-between items-center p-2'>
                    <img className='m-2 w-1/2' src={assets.logo} />
                    <div className='relative py-2.5 align-center text-center cursor-pointer rounded-4xl group'>
                        <img className='w-5' src={assets.menu_icon} alt="" />
                        <div className='absolute right-0 top-full mt-2 bg-white text-black rounded-lg shadow-lg p-3 w-40 opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all duration-200 z-10'>
                            <p onClick={handleEditProfile} className='text-sm hover:bg-gray-100 px-2 py-1.5 rounded cursor-pointer'>Edit Profile</p>
                            <hr className='h-[1px] bg-gray-200 my-2' />
                            <p className='text-sm hover:bg-gray-100 px-2 py-1.5 rounded cursor-pointer'>Settings</p>
                            <hr className='h-[1px] bg-gray-200 my-2' />
                            <p onClick={handleLogout} className='text-sm hover:bg-gray-100 px-2 py-1.5 rounded cursor-pointer text-red-600'>Logout</p>
                        </div>
                    </div>
                </div>

                <div className='flex items-center justify-center gap-3 p-2 border-t border-b border-blue-400'>
                    <span className='text-white text-lg'>Welcome, {user?.username}</span>
                    
                </div>

                <div className='flex items-center gap-4 rounded m-1 p-3'>
                    <img className='w-1/4 lg:w-4' src={assets.search_icon} alt="" />
                    <input 
                        className='w-3/4 text-white rounded bg-transparent border-none outline-none placeholder-blue-200' 
                        type="text" 
                        placeholder={isRequestInProgress ? 'Searching...' : 'Search users...'} 
                        value={searchTerm}
                        onChange={handleSearchChange}
                        disabled={isRequestInProgress}
                    />
                    {isRequestInProgress && (
                        <div className='w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin'></div>
                    )}
                </div>
            </div>
            <div className='bg-blue-400 block items-center gap-3 p-4 overflow-y-auto h-[calc(100vh-180px)] [&::-webkit-scrollbar]:w-2 [&::-webkit-scrollbar-track]:bg-gray-600 [&::-webkit-scrollbar-track]:rounded-full [&::-webkit-scrollbar-thumb]:bg-blue-600 [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:hover:bg-blue-700'>
                {searchTerm.trim() && (
                    <div className='mb-3 p-2 bg-blue-500 rounded-lg'>
                        <div className='text-white text-sm font-medium'>
                            Search results for "{searchTerm}"
                        </div>
                        <div className='text-blue-200 text-xs'>
                            {displayUsers.length} user{displayUsers.length !== 1 ? 's' : ''} found
                        </div>
                    </div>
                )}
                {loading ? (
                    <div className='flex justify-center items-center h-32'>
                        <div className='text-white'>Loading users...</div>
                    </div>
                ) : displayUsers.length === 0 ? (
                    <div className='flex justify-center items-center h-32'>
                        <div className='text-white text-center'>
                            {searchTerm.trim() ? 'No users found' : 'No users available'}
                        </div>
                    </div>
                ) : (
                    displayUsers.map((userItem) => (
                        <div 
                            key={userItem._id} 
                            className={`flex gap-3 border border-blue-500/30 p-3 my-2 items-center hover:bg-blue-300 rounded-lg transition-all duration-200 ease-in-out shadow-sm hover:shadow-md cursor-pointer ${
                                selectedUser?._id === userItem._id ? 'bg-blue-200 border-blue-400' : ''
                            }`}
                            onClick={() => onUserSelect && onUserSelect(userItem)}
                        >
                            <div className='relative'>
                                <img 
                                    className='w-10 h-10 rounded-full object-cover flex-shrink-0' 
                                    src={userItem.profile?.avatar || userItem.avatar || assets.profile_img} 
                                    alt={userItem.username}
                                />
                                {userItem.isOnline && (
                                    <div className='absolute -bottom-1 -right-1 w-3 h-3 bg-green-500 rounded-full border-2 border-blue-400'></div>
                                )}
                            </div>
                            <div className='flex-1 min-w-0'>
                                <div className='flex items-center gap-2'>
                                    <p className='text-base font-semibold text-white truncate'>
                                        {userItem.profile?.fullName || userItem.username}
                                    </p>
                                    {userItem.isOnline && (
                                        <span className='text-xs text-green-300'>Online</span>
                                    )}
                                    {/*{Todo} Last message here */}
                                </div>
                            </div>
                        </div>
                    ))
                )}
            </div>
        </div>
    )
}

export default ChatList