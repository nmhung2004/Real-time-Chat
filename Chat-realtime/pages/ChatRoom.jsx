import React, { useState } from 'react'
import ChatList from '../components/ChatList/ChatList'
import ChatBox from '../components/ChatBox/ChatBox'
import ChatInfo from '../components/ChatInfo/ChatInfo'

const ChatRoom = () => {
  const [selectedUser, setSelectedUser] = useState(null);

  const handleUserSelect = (user) => {
    setSelectedUser(user);
  };

  return (
    <div className='flex justify-between h-screen'>
      <ChatList onUserSelect={handleUserSelect} selectedUser={selectedUser} />
      <ChatBox selectedUser={selectedUser} />
      <ChatInfo selectedUser={selectedUser} />
    </div>
  )
}

export default ChatRoom