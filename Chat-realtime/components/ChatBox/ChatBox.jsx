import React, { useState, useEffect, useRef } from 'react'
import assets from '../../assets/assets'
import { chatMessagesRoute, chatSendRoute, chatEnsureRoute } from '../../utils/APIRoutes'
import { getAuthConfig, getAuthToken } from '../../utils/authUtils'
import { useAuth } from '../../context/AuthContext'
import { useSocket } from '../../context/SocketContext'

const ChatBox = ({ selectedUser }) => {
  const { user } = useAuth()
  const { socket, isConnected } = useSocket()
  const [messages, setMessages] = useState([])
  const [newMessage, setNewMessage] = useState('')
  const [currentChat, setCurrentChat] = useState(null)
  const [loading, setLoading] = useState(false)
  const [isTyping, setIsTyping] = useState(false)
  const [typingUsers, setTypingUsers] = useState([])
  const [selectedImage, setSelectedImage] = useState(null)
  const [imagePreview, setImagePreview] = useState(null)
  const [zoomedImage, setZoomedImage] = useState(null)
  const messagesEndRef = useRef(null)
  const typingTimeoutRef = useRef(null)
  const fileInputRef = useRef(null)


  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" })
  }

  useEffect(() => {
    scrollToBottom()
  }, [messages])

  // Load messages when selectedUser changes
  useEffect(() => {
    if (selectedUser) {
      loadChatAndMessages()
    } else {
      setMessages([])
      setCurrentChat(null)
    }
  }, [selectedUser])

  // Socket.IO event listeners
  useEffect(() => {
    if (!socket) return

    // Listen for new messages
    const handleReceiveMessage = (messageData) => {
      if (messageData.chatId === currentChat?._id) {
        console.log('Received real-time message:', messageData)
        console.log('Current user ID:', user?.id || user?._id)
        console.log('Message sender ID:', messageData.senderId)
        
        // Don't add messages from the current user (they're already handled by the send function)
        const currentUserId = user?.id || user?._id
        if (messageData.senderId === currentUserId) {
          console.log('Ignoring message from current user (already handled)')
          return
        }
        
        const newMessage = {
          _id: Date.now().toString(), // Temporary ID for real-time messages
          chatId: messageData.chatId,
          text: messageData.text,
          image: messageData.image,
          senderId: {
            _id: messageData.senderId, // This should be the user ID string
            username: messageData.sender.username,
            avatar: messageData.sender.avatar,
            profile: {
              fullName: messageData.sender.fullName || messageData.sender.username,
              avatar: messageData.sender.avatar
            }
          },
          createdAt: messageData.timestamp
        }
        setMessages(prev => [...prev, newMessage])
      }
    }

    // Listen for typing indicators
    const handleUserTyping = (data) => {
      if (data.userId !== user?.id && data.userId !== user?._id) {
        setTypingUsers(prev => {
          if (data.isTyping) {
            return [...prev.filter(u => u.userId !== data.userId), { userId: data.userId, username: data.username }]
          } else {
            return prev.filter(u => u.userId !== data.userId)
          }
        })
      }
    }

    socket.on('receive-message', handleReceiveMessage)
    socket.on('user-typing', handleUserTyping)

    return () => {
      socket.off('receive-message', handleReceiveMessage)
      socket.off('user-typing', handleUserTyping)
    }
  }, [socket, currentChat, user])

  // Join/leave chat room when currentChat changes
  useEffect(() => {
    if (socket && currentChat) {
      socket.emit('join-chat', currentChat._id)
      
      return () => {
        socket.emit('leave-chat', currentChat._id)
      }
    }
  }, [socket, currentChat])

  const loadChatAndMessages = async () => {
    if (!selectedUser) return

    try {
      setLoading(true)
      
      // First, ensure chat exists
      const chatResponse = await fetch(chatEnsureRoute, {
        method: 'POST',
        ...getAuthConfig(),
        body: JSON.stringify({ userId: selectedUser._id })
      })

      if (!chatResponse.ok) {
        const errorData = await chatResponse.json()
        console.error('Chat creation error:', errorData)
        throw new Error(`Failed to create/load chat: ${errorData.message || 'Unknown error'}`)
      }

      const chatData = await chatResponse.json()
      console.log('Chat data received:', chatData)
      if (chatData.success) {
        setCurrentChat(chatData.chat)
        
        // Load messages for this chat
        const messagesResponse = await fetch(chatMessagesRoute(chatData.chat._id), {
          ...getAuthConfig()
        })

        if (messagesResponse.ok) {
          const messagesData = await messagesResponse.json()
          if (messagesData.success) {
            setMessages(messagesData.messages)
          }
        }
      }
    } catch (error) {
      console.error('Error loading chat:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleSendMessage = async (e) => {
    e.preventDefault()
    if ((!newMessage.trim() && !selectedImage) || !currentChat) return

    const messageText = newMessage.trim()
    setNewMessage('')

    // Immediately add the message to local state so it appears on the right side
    const tempMessage = {
      _id: `temp-${Date.now()}`,
      chatId: currentChat._id,
      text: messageText,
      image: selectedImage ? imagePreview : null,
      senderId: {
        _id: user?.id || user?._id,
        username: user?.username,
        avatar: user?.avatar,
        profile: {
          fullName: user?.profile?.fullName || user?.username,
          avatar: user?.avatar
        }
      },
      createdAt: new Date()
    }
    setMessages(prev => [...prev, tempMessage])

    try {
      // Send message via Socket.IO for real-time delivery
      if (socket && isConnected) {
        socket.emit('send-message', {
          chatId: currentChat._id,
          text: messageText,
          image: selectedImage ? imagePreview : null
        })
      }

      // Also save to database via API
      const formData = new FormData()
      formData.append('chatId', currentChat._id)
      formData.append('text', messageText)
      if (selectedImage) {
        formData.append('image', selectedImage)
      }

      const token = getAuthToken()
      console.log('Token for image upload:', token ? 'Token exists' : 'No token found')
      
      const response = await fetch(chatSendRoute, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`
        },
        body: formData
      })

      if (response.ok) {
        const data = await response.json()
        if (data.success) {
          // Replace temp message with real message from database
          setMessages(prev => prev.map(msg => 
            msg._id === tempMessage._id ? data.message : msg
          ))
        }
      }
    } catch (error) {
      console.error('Error sending message:', error)
      // Remove temp message if sending failed
      setMessages(prev => prev.filter(msg => msg._id !== tempMessage._id))
    } finally {
      // Clear image selection
      removeImage()
    }
  }

  // Handle typing indicators
  const handleTyping = (e) => {
    setNewMessage(e.target.value)
    
    if (socket && currentChat) {
      if (!isTyping) {
        setIsTyping(true)
        socket.emit('typing', { chatId: currentChat._id, isTyping: true })
      }

      // Clear existing timeout
      if (typingTimeoutRef.current) {
        clearTimeout(typingTimeoutRef.current)
      }

      // Set new timeout to stop typing indicator
      typingTimeoutRef.current = setTimeout(() => {
        setIsTyping(false)
        socket.emit('typing', { chatId: currentChat._id, isTyping: false })
      }, 1000)
    }
  }

  // Handle image selection
  const handleImageSelect = (e) => {
    const file = e.target.files[0]
    if (file) {
      // Validate file type
      if (!file.type.startsWith('image/')) {
        alert('Please select an image file')
        return
      }
      
      // Validate file size (max 5MB)
      if (file.size > 5 * 1024 * 1024) {
        alert('Image size should be less than 5MB')
        return
      }
      
      setSelectedImage(file)
      
      // Create preview
      const reader = new FileReader()
      reader.onload = (e) => {
        setImagePreview(e.target.result)
      }
      reader.readAsDataURL(file)
    }
  }

  // Remove selected image
  const removeImage = () => {
    setSelectedImage(null)
    setImagePreview(null)
    if (fileInputRef.current) {
      fileInputRef.current.value = ''
    }
  }

  // Handle image zoom
  const handleImageZoom = (imageUrl) => {
    setZoomedImage(imageUrl)
  }

  // Close image zoom
  const closeImageZoom = () => {
    setZoomedImage(null)
  }

  // Handle keyboard events for modal
  useEffect(() => {
    const handleKeyDown = (event) => {
      if (event.key === 'Escape' && zoomedImage) {
        closeImageZoom()
      }
    }

    if (zoomedImage) {
      document.addEventListener('keydown', handleKeyDown)
      // Prevent body scroll when modal is open
      document.body.style.overflow = 'hidden'
    }

    return () => {
      document.removeEventListener('keydown', handleKeyDown)
      document.body.style.overflow = 'unset'
    }
  }, [zoomedImage])
  return (
    <div className='container border-x h-screen relative'>
        {/* Chat Header - Only show when user is selected */}
        {selectedUser && (
        <div className='flex px-2.5 py-3 gap-2 items-center border-b'>
                <img 
                    className='w-12 h-12 rounded-full object-cover m-2' 
                    src={selectedUser?.profile?.avatar || selectedUser?.avatar || assets.profile_img} 
                    alt={selectedUser?.username || 'User'} 
                />
            <div className='block min-w-0 flex-1'>
                    <p className='flex text-lg font-semibold'>
                        {selectedUser?.profile?.fullName || selectedUser?.username || 'Select a user'}
                    </p>
                <div className='flex items-center gap-1 text-sm text-green-500'>
                        {selectedUser?.isOnline ? (
                            <>
                    <img src={assets.green_dot}/>
                    <h2>Active</h2>
                            </>
                        ) : (
                            <h2 className='text-gray-500'>Offline</h2>
                        )}
                    </div>
                    {/* Connection status */}
                    <div className='flex items-center gap-1 text-xs'>
                        <div className={`w-2 h-2 rounded-full ${isConnected ? 'bg-green-500' : 'bg-red-500'}`}></div>
                        <span className={isConnected ? 'text-green-600' : 'text-red-600'}>
                            {isConnected ? 'Connected' : 'Disconnected'}
                        </span>
                    </div>
                </div>
                <img className='w-7 cursor-pointer' src={assets.help_icon}/>
            </div>
        )}

        <div className={`${selectedUser ? 'h-[calc(100vh-180px)]' : 'h-[calc(100vh-0px)]'} pt-6 overflow-y-auto px-4 [&::-webkit-scrollbar]:w-2 [&::-webkit-scrollbar-track]:bg-gray-200 [&::-webkit-scrollbar-track]:rounded-full [&::-webkit-scrollbar-thumb]:bg-gray-400 [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:hover:bg-gray-500`}>
            {!selectedUser ? (
                <div className='flex items-center justify-center h-full'>
                    <div className='text-center text-gray-500'>
                        <p className='text-xl font-semibold mb-2'>Welcome to Chat</p>
                        <p className='text-sm'>Select a user from the list to start chatting</p>
        </div>
                </div>
            ) : loading ? (
                <div className='flex items-center justify-center h-full'>
                    <div className='text-center text-gray-500'>
                        <p className='text-lg'>Loading messages...</p>
            </div>
                </div>
            ) : (
                <>
                    {messages.length === 0 ? (
                        <div className='flex items-center justify-center h-full'>
                            <div className='text-center text-gray-500'>
                                <p className='text-lg'>No messages yet</p>
                                <p className='text-sm'>Start the conversation!</p>
                            </div>
                        </div>
                    ) : (
                        <>
                        {messages.map((message) => {
                            // Simplified and reliable message role detection
                            const senderId = message.senderId._id || message.senderId;
                            const currentUserId = user?.id || user?._id;
                            
                            // Direct comparison with string conversion for safety
                            const isOwnMessage = String(senderId) === String(currentUserId);
                            
                            // Debug logging for message role detection
                            console.log('Message role check:', {
                                messageId: message._id,
                                messageText: message.text,
                                senderId,
                                currentUserId,
                                isOwnMessage,
                                senderUsername: message.senderId.username,
                                senderIdType: typeof senderId,
                                currentUserIdType: typeof currentUserId,
                                senderIdStructure: message.senderId,
                                userStructure: user
                            });
                            
                            const messageTime = new Date(message.createdAt).toLocaleTimeString([], { 
                                hour: '2-digit', 
                                minute: '2-digit' 
                            })
                            
                            return (
                                <div key={message._id} className={`flex gap-2 mb-4 ${isOwnMessage ? 'justify-end' : 'justify-start'}`}>
                                    {!isOwnMessage && (
                                        <div className="flex flex-col items-center">
                                            <img 
                                                className='w-8 h-8 rounded-full object-cover flex-shrink-0' 
                                                src={message.senderId.profile?.avatar || message.senderId.avatar || assets.profile_img} 
                                                alt={message.senderId.username}
                                            />
                                        </div>
                                    )}
                                    <div className={`flex flex-col max-w-[70%] ${isOwnMessage ? 'items-end' : 'items-start'}`}>
                                        <div className={`flex items-center gap-2 mb-1 ${isOwnMessage ? 'justify-end' : 'justify-start'}`}>
                                            {!isOwnMessage && (
                                                <span className="text-xs text-gray-600 font-medium">
                                                    {message.senderId.profile?.fullName || message.senderId.username}
                                                </span>
                                            )}
                                            {isOwnMessage && (
                                                <span className="text-xs text-blue-600 font-medium">
                                                    You
                                                </span>
                                            )}
                                        </div>
                                        <div className={`px-4 py-2.5 rounded-2xl shadow-sm ${
                                            isOwnMessage 
                                                ? 'bg-blue-500 text-white rounded-tr-sm' 
                                                : 'bg-gray-200 text-gray-800 rounded-tl-sm'
                                        }`}>
                                            {message.image && (
                                                <div className="mb-2">
                                                    <img 
                                                        src={message.image} 
                                                        alt="Shared image" 
                                                        className="max-w-full h-auto max-h-64 rounded-lg cursor-pointer hover:opacity-90 transition-opacity"
                                                        onClick={() => handleImageZoom(message.image)}
                                                    />
                                                </div>
                                            )}
                                            {message.text && (
                                                <p>{message.text}</p>
                                            )}
                                        </div>
                                        <span className={`text-xs text-gray-500 mt-1 ${isOwnMessage ? 'text-right' : 'text-left'}`}>
                                            {messageTime}
                                        </span>
                                    </div>
                                    {isOwnMessage && (
                                        <div className="flex flex-col items-center">
                                            <img 
                                                className='w-8 h-8 rounded-full object-cover flex-shrink-0' 
                                                src={user?.profile?.avatar || user?.avatar || assets.profile_img} 
                                                alt={user?.username}
                                            />
                                        </div>
                                    )}
            </div>
                            )
                        })}
                        </>
                    )}
                    
                    {/* Typing indicators */}
                    {typingUsers.length > 0 && (
                        <div className="flex items-center gap-2 mb-4">
                            <div className="flex gap-1">
                                <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce"></div>
                                <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{animationDelay: '0.1s'}}></div>
                                <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{animationDelay: '0.2s'}}></div>
                </div>
                            <span className="text-sm text-gray-500">
                                {typingUsers.map(u => u.username).join(', ')} {typingUsers.length === 1 ? 'is' : 'are'} typing...
                            </span>
            </div>
                    )}

                    <div ref={messagesEndRef} />
                </>
            )}
        </div>

        {/* Image Preview */}
        {imagePreview && (
            <div className='absolute bottom-20 left-4 right-4 bg-white border border-gray-300 rounded-lg p-3 shadow-lg'>
                <div className='flex items-center justify-between mb-2'>
                    <span className='text-sm font-medium text-gray-700'>Image Preview</span>
                    <button 
                        type="button"
                        onClick={removeImage}
                        className='text-red-500 hover:text-red-700 text-sm'
                    >
                        Remove
                    </button>
                </div>
                <img 
                    src={imagePreview} 
                    alt="Preview" 
                    className='max-w-full h-32 object-cover rounded'
                />
            </div>
        )}

        {/* Chat Input - Only show when user is selected */}
        {selectedUser && (
            <form onSubmit={handleSendMessage} className='flex items-center gap-3 px-4 py-3 bg-white absolute bottom-0 left-0 right-0 w-full border-t'>
                <input 
                    className='flex-1 p-2.5 border border-gray-300 rounded-lg focus:outline-none focus:border-blue-500' 
                    type="text" 
                    placeholder='Type here...'
                    value={newMessage}
                    onChange={handleTyping}
                />
                <input 
                    ref={fileInputRef}
                    type="file" 
                    id='image' 
                    accept='image/png, image/jpg, image/jpeg, image/gif, image/webp' 
                    hidden 
                    onChange={handleImageSelect}
                />
                <label htmlFor="image" className="cursor-pointer">
                <img className='w-10 h-10' src={assets.gallery_icon} alt="" />
            </label>
                <button 
                    type="submit"
                    disabled={!newMessage.trim() && !selectedImage}
                    className={`w-10 h-10 ${(newMessage.trim() || selectedImage) ? 'cursor-pointer' : 'cursor-not-allowed opacity-50'}`}
                >
                    <img src={assets.send_button} alt="Send" />
                </button>
            </form>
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

export default ChatBox