import React, { useState, useEffect } from 'react'
import assets from '../../assets/assets'
import { useAuth } from '../../context/AuthContext'
import { useSocket } from '../../context/SocketContext'
import { chatMediaRoute } from '../../utils/APIRoutes'
import { getAuthConfig, logout } from '../../utils/authUtils'

const ChatInfo = ({ selectedUser }) => {
    const { user } = useAuth();
    const { socket, isConnected } = useSocket();
    const [userInfo, setUserInfo] = useState(null);
    const [mediaFiles, setMediaFiles] = useState([]);
    const [loading, setLoading] = useState(false);
    const [zoomedImage, setZoomedImage] = useState(null);

    // Load user information when selectedUser changes
    useEffect(() => {
        if (selectedUser) {
            setUserInfo(selectedUser);
            loadChatMedia();
        } else {
            setUserInfo(null);
            setMediaFiles([]);
        }
    }, [selectedUser]);

    // Listen for new messages with images to refresh media
    useEffect(() => {
        if (!socket) return;

        const handleNewMessage = (messageData) => {
            // If the message has an image and is from the selected user's chat, refresh media
            if (messageData.image && selectedUser) {
                loadChatMedia();
            }
        };

        socket.on('receive-message', handleNewMessage);

        return () => {
            socket.off('receive-message', handleNewMessage);
        };
    }, [socket, selectedUser]);

    // Load chat media files - only actual pictures sent between users
    const loadChatMedia = async () => {
        if (!selectedUser) return;
        
        try {
            setLoading(true);
            
            // Get the chat ID by ensuring chat exists first
            const ensureChatResponse = await fetch('http://localhost:5000/api/chat/ensure-chat', {
                method: 'POST',
                ...getAuthConfig(),
                body: JSON.stringify({
                    userId: selectedUser._id
                })
            });
            
            if (ensureChatResponse.ok) {
                const chatData = await ensureChatResponse.json();
                if (chatData.success && chatData.chat) {
                    const chatId = chatData.chat._id;
                    
                    // Fetch media from the chat
                    const mediaResponse = await fetch(chatMediaRoute(chatId), {
                        method: 'GET',
                        ...getAuthConfig()
                    });
                    
                    if (mediaResponse.ok) {
                        const mediaData = await mediaResponse.json();
                        if (mediaData.success) {
                            setMediaFiles(mediaData.data.media || []);
                        }
                    }
                }
            }
        } catch (error) {
            console.error('Error loading chat media:', error);
        } finally {
            setLoading(false);
        }
    };

    // Handle image zoom
    const handleImageZoom = (imageUrl) => {
        setZoomedImage(imageUrl);
    };

    // Close image zoom
    const closeImageZoom = () => {
        setZoomedImage(null);
    };

    // Handle logout
    const handleLogout = async () => {
        const confirmed = window.confirm('Are you sure you want to logout?');
        if (confirmed) {
            try {
                await logout();
            } catch (error) {
                console.error('Error during logout:', error);
            }
        }
    };

    // Handle keyboard events for modal
    useEffect(() => {
        const handleKeyDown = (event) => {
            if (event.key === 'Escape' && zoomedImage) {
                closeImageZoom();
            }
        };

        if (zoomedImage) {
            document.addEventListener('keydown', handleKeyDown);
            document.body.style.overflow = 'hidden';
        }

        return () => {
            document.removeEventListener('keydown', handleKeyDown);
            document.body.style.overflow = 'unset';
        };
    }, [zoomedImage]);

    return (
        <div className='bg-blue-300 container w-1/4 border-l h-full m-2 overflow-y-scroll scrollbar-thin scrollbar-thumb-blue-500 scrollbar-track-gray-200'>
            {!selectedUser ? (
                <>
                    <div className='bg-blue-500 align-center pt-10 p-2 flex flex-col gap-3 items-center'>
                        <div className='text-center text-white'>
                            <h2 className='text-lg font-semibold mb-2'>Chat Info</h2>
                            <p className='text-sm'>Select a user to view chat information</p>
                        </div>
                    </div>
                    
                    {/* Settings and Logout - Always show */}
                    <div className='bg-blue-300 flex flex-col items-center justify-center py-10 gap-2'>
                        <button className='bg-gray-400 border px-2 py-1 rounded-3xl hover:bg-gray-300 cursor-pointer text-sm'>
                            Settings
                        </button>
                        <button 
                            onClick={handleLogout}
                            className='bg-gray-400 border px-2 py-1 rounded-3xl hover:bg-gray-300 cursor-pointer text-red-600 text-sm'
                        >
                            Logout
                        </button>
                    </div>
                </>
            ) : (
                <>
                    <div className='bg-blue-500 align-center pt-10 p-2 flex flex-col gap-3 items-center'>
                        <img 
                            className='max-w-[100px] rounded-full object-cover' 
                            src={userInfo?.profile?.avatar || userInfo?.avatar || assets.profile_img} 
                            alt={userInfo?.username}
                        />
                        <h2 className='text-lg font-semibold text-white'>
                            {userInfo?.profile?.fullName || userInfo?.username || 'Unknown User'}
                        </h2>
                        <span className='flex items-center gap-1'>
                            {userInfo?.isOnline ? (
                                <>
                                    <img className='max-w-[15px]' src={assets.green_dot} alt="" />
                                    <p className='text-sm text-green-500'>Online</p>
                                </>
                            ) : (
                                <>
                                    <div className='w-3 h-3 bg-gray-400 rounded-full'></div>
                                    <p className='text-sm text-gray-400'>
                                        Last seen: {userInfo?.lastSeen ? new Date(userInfo.lastSeen).toLocaleString() : 'Unknown'}
                                    </p>
                                </>
                            )}
                        </span>
                        <p className='text-sm text-center text-white'>
                            {userInfo?.profile?.bio || userInfo?.email || 'No bio available'}
                        </p>
                        <div className='flex items-center gap-2 text-xs text-blue-200'>
                            <span>Email: {userInfo?.email}</span>
                        </div>
                    </div>
                    <hr />
                    <div className='bg-blue-400 flex flex-col gap-3 p-4 align-center justify-center mt-2'>
                        <p className='text-center text-lg font-semibold text-white'>Media</p>
                        {loading ? (
                            <div className='text-center text-white'>Loading media...</div>
                        ) : mediaFiles.length > 0 ? (
                            <div className='grid grid-cols-3 gap-2'>
                                {mediaFiles.map((media) => (
                                    <img 
                                        key={media.id}
                                        src={media.url} 
                                        alt={`Media ${media.id}`}
                                        className='w-full h-16 object-cover rounded cursor-pointer hover:opacity-80 transition-opacity'
                                        onClick={() => handleImageZoom(media.url)}
                                    />
                                ))}
                            </div>
                        ) : (
                            <div className='text-center text-white text-sm'>No pictures shared in this chat yet</div>
                        )}
                    </div>


                    {/* Connection Status */}
                    <div className='bg-blue-600 flex flex-col gap-2 p-4 mt-2'>
                        <p className='text-center text-sm font-semibold text-white'>Connection Status</p>
                        <div className='flex items-center justify-center gap-2'>
                            <div className={`w-3 h-3 rounded-full ${isConnected ? 'bg-green-500' : 'bg-red-500'}`}></div>
                            <span className='text-xs text-white'>
                                {isConnected ? 'Connected' : 'Disconnected'}
                            </span>
                        </div>
                    </div>
                    
                    {/* Settings and Logout - Always show */}
                    <div className='bg-blue-300 flex flex-col items-center justify-center py-10 gap-2'>
                        <button className='bg-gray-400 border px-2 py-1 rounded-3xl hover:bg-gray-300 cursor-pointer text-sm'>
                            Settings
                        </button>
                        <button 
                            onClick={handleLogout}
                            className='bg-gray-400 border px-2 py-1 rounded-3xl hover:bg-gray-300 cursor-pointer text-red-600 text-sm'
                        >
                            Logout
                        </button>
                    </div>
                </>
            )}

            {/* Image Zoom Modal */}
            {zoomedImage && (
                <div 
                    className="fixed inset-0 bg-black bg-opacity-75 flex items-center justify-center z-50"
                    onClick={closeImageZoom}
                >
                    <div className="relative max-w-4xl max-h-4xl w-full h-full flex items-center justify-center p-4">
                        {/* Close button */}
                        <button
                            onClick={closeImageZoom}
                            className="absolute top-4 right-4 z-10 bg-white bg-opacity-20 hover:bg-opacity-30 text-white rounded-full w-10 h-10 flex items-center justify-center transition-all duration-200"
                        >
                            <svg 
                                className="w-6 h-6" 
                                fill="none" 
                                stroke="currentColor" 
                                viewBox="0 0 24 24"
                            >
                                <path 
                                    strokeLinecap="round" 
                                    strokeLinejoin="round" 
                                    strokeWidth={2} 
                                    d="M6 18L18 6M6 6l12 12" 
                                />
                            </svg>
                        </button>
                        
                        {/* Zoomed image */}
                        <img 
                            src={zoomedImage} 
                            alt="Zoomed image" 
                            className="max-w-full max-h-full object-contain rounded-lg shadow-2xl"
                            onClick={(e) => e.stopPropagation()}
                        />
                    </div>
                </div>
            )}
        </div>
    )
}

export default ChatInfo