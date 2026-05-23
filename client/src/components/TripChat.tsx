import React, { useState, useEffect, useRef } from 'react';
import { useQuery, useMutation, useQueryClient } from 'react-query';
import axios from 'axios';
import { format } from 'date-fns';
import toast from 'react-hot-toast';
import { Send, MessageCircle, Users } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useSocket } from '../contexts/SocketContext';

interface TripChatProps {
  tripId: string;
  tripMembers?: Array<{ user: { _id: string; name: string } }>;
}

interface Message {
  _id: string;
  content: string;
  sender: {
    _id: string;
    name: string;
    avatar?: string;
  };
  type: 'text' | 'system' | 'expense' | 'activity';
  createdAt: string;
  readBy: Array<{
    user: string;
    readAt: string;
  }>;
}

export default function TripChat({ tripId, tripMembers = [] }: TripChatProps) {
  const [newMessage, setNewMessage] = useState('');
  const [isExpanded, setIsExpanded] = useState(false);
  const [isTyping, setIsTyping] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const typingTimeoutRef = useRef<NodeJS.Timeout>();
  const { user } = useAuth();
  const { socket, isConnected, onlineUsers, typingUsers } = useSocket();
  const queryClient = useQueryClient();

  const { data: messages, isLoading } = useQuery(
    ['messages', tripId],
    async () => {
      const response = await axios.get(`/api/messages/trip/${tripId}`);
      return response.data;
    },
    {
      refetchInterval: isConnected ? false : 5000, // Only poll if not connected to socket
    }
  );

  const { data: unreadCount } = useQuery(
    ['unreadMessages', tripId],
    async () => {
      const response = await axios.get(`/api/messages/trip/${tripId}/unread`);
      return response.data.unreadCount;
    },
    {
      refetchInterval: 10000,
    }
  );

  const sendMessageMutation = useMutation(
    (messageData: { trip: string; content: string }) =>
      axios.post('/api/messages', messageData),
    {
      onSuccess: (response) => {
        // Don't invalidate queries since real-time updates handle this
        setNewMessage('');
        
        // Stop typing indicator
        if (socket && isTyping) {
          socket.emit('typing-stop', tripId);
          setIsTyping(false);
        }
      },
      onError: (error: any) => {
        toast.error(error.response?.data?.message || 'Failed to send message');
      }
    }
  );

  const markAsReadMutation = useMutation(
    (messageId: string) => axios.put(`/api/messages/${messageId}/read`),
    {
      onSuccess: () => {
        queryClient.invalidateQueries(['unreadMessages', tripId]);
      }
    }
  );

  const handleSendMessage = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMessage.trim()) return;

    sendMessageMutation.mutate({
      trip: tripId,
      content: newMessage.trim()
    });
  };

  const handleTyping = (value: string) => {
    setNewMessage(value);
    
    if (!socket) return;

    if (value.trim() && !isTyping) {
      socket.emit('typing-start', tripId);
      setIsTyping(true);
    }

    // Clear existing timeout
    if (typingTimeoutRef.current) {
      clearTimeout(typingTimeoutRef.current);
    }

    // Set new timeout to stop typing indicator
    typingTimeoutRef.current = setTimeout(() => {
      if (socket && isTyping) {
        socket.emit('typing-stop', tripId);
        setIsTyping(false);
      }
    }, 1000);
  };

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    if (isExpanded) {
      scrollToBottom();
    }
  }, [messages, isExpanded]);

  // Socket event handlers
  useEffect(() => {
    if (!socket || !isExpanded) return;

    // Join trip room when chat is opened
    socket.emit('join-trip', tripId);

    // Listen for new messages
    const handleNewMessage = (data: any) => {
      queryClient.setQueryData(['messages', tripId], (oldMessages: any) => {
        if (!oldMessages) return [data.message];
        return [...oldMessages, data.message];
      });
      queryClient.invalidateQueries(['unreadMessages', tripId]);
    };

    // Listen for expense updates
    const handleExpenseUpdate = (data: any) => {
      queryClient.invalidateQueries(['expenses', tripId]);
      queryClient.invalidateQueries(['balance', tripId]);
      queryClient.invalidateQueries(['trip', tripId]);
      toast.success(`New expense added: ${data.expense.title}`);
    };

    // Listen for activity updates
    const handleActivityUpdate = (data: any) => {
      queryClient.invalidateQueries(['trip', tripId]);
      toast.success('Trip itinerary updated!');
    };

    // Listen for packing list updates
    const handlePackingUpdate = (data: any) => {
      queryClient.invalidateQueries(['packingLists', tripId]);
      toast.success('Packing list updated!');
    };

    socket.on('message-received', handleNewMessage);
    socket.on('expense-update', handleExpenseUpdate);
    socket.on('activity-update', handleActivityUpdate);
    socket.on('packing-list-update', handlePackingUpdate);

    return () => {
      socket.off('message-received', handleNewMessage);
      socket.off('expense-update', handleExpenseUpdate);
      socket.off('activity-update', handleActivityUpdate);
      socket.off('packing-list-update', handlePackingUpdate);
      socket.emit('leave-trip', tripId);
    };
  }, [socket, isExpanded, tripId, queryClient]);

  useEffect(() => {
    // Mark messages as read when chat is expanded
    if (isExpanded && messages) {
      messages.forEach((message: Message) => {
        const isRead = message.readBy.some(read => read.user === user?.id);
        if (!isRead && message.sender._id !== user?.id) {
          markAsReadMutation.mutate(message._id);
        }
      });
    }
  }, [isExpanded, messages, user?.id]);

  if (!isExpanded) {
    return (
      <div className="fixed bottom-4 right-4 z-50">
        <button
          onClick={() => setIsExpanded(true)}
          className="bg-primary-600 text-white p-3 rounded-full shadow-lg hover:bg-primary-700 transition-colors relative"
        >
          <MessageCircle className="h-6 w-6" />
          {unreadCount > 0 && (
            <span className="absolute -top-2 -right-2 bg-red-500 text-white text-xs rounded-full h-5 w-5 flex items-center justify-center">
              {unreadCount > 9 ? '9+' : unreadCount}
            </span>
          )}
        </button>
      </div>
    );
  }

  return (
    <div className="fixed bottom-4 right-4 w-80 h-96 bg-white rounded-lg shadow-xl border z-50 flex flex-col">
      {/* Header */}
      <div className="flex justify-between items-center p-4 border-b bg-primary-600 text-white rounded-t-lg">
        <div>
          <h3 className="font-semibold">Trip Chat</h3>
          <div className="flex items-center space-x-2 text-xs text-primary-100">
            <div className={`w-2 h-2 rounded-full ${isConnected ? 'bg-green-400' : 'bg-red-400'}`} />
            <span>{isConnected ? 'Connected' : 'Connecting...'}</span>
            {onlineUsers.size > 0 && (
              <>
                <Users className="h-3 w-3 ml-2" />
                <span>{onlineUsers.size} online</span>
              </>
            )}
          </div>
        </div>
        <button
          onClick={() => setIsExpanded(false)}
          className="text-white hover:text-gray-200"
        >
          ✕
        </button>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-4 space-y-3">
        {isLoading ? (
          <div className="text-center text-gray-500">Loading messages...</div>
        ) : messages?.length === 0 ? (
          <div className="text-center text-gray-500">
            <MessageCircle className="h-8 w-8 mx-auto mb-2 text-gray-400" />
            <p>No messages yet</p>
            <p className="text-sm">Start the conversation!</p>
          </div>
        ) : (
          messages?.map((message: Message) => (
            <div
              key={message._id}
              className={`flex ${
                message.sender._id === user?.id ? 'justify-end' : 'justify-start'
              }`}
            >
              <div
                className={`max-w-xs px-3 py-2 rounded-lg ${
                  message.sender._id === user?.id
                    ? 'bg-primary-600 text-white'
                    : 'bg-gray-100 text-gray-900'
                }`}
              >
                {message.sender._id !== user?.id && (
                  <p className="text-xs font-medium mb-1">{message.sender.name}</p>
                )}
                <p className="text-sm">{message.content}</p>
                <p
                  className={`text-xs mt-1 ${
                    message.sender._id === user?.id ? 'text-primary-100' : 'text-gray-500'
                  }`}
                >
                  {format(new Date(message.createdAt), 'HH:mm')}
                </p>
              </div>
            </div>
          ))
        )}
        
        {/* Typing Indicator */}
        {typingUsers.get(tripId) && typingUsers.get(tripId)!.length > 0 && (
          <div className="flex justify-start">
            <div className="bg-gray-100 text-gray-600 px-3 py-2 rounded-lg text-sm">
              <div className="flex items-center space-x-1">
                <div className="flex space-x-1">
                  <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
                  <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
                  <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
                </div>
                <span className="ml-2">
                  {typingUsers.get(tripId)?.map(userId => {
                    const member = tripMembers.find(m => m.user._id === userId);
                    return member?.user.name || 'Someone';
                  }).join(', ')} typing...
                </span>
              </div>
            </div>
          </div>
        )}
        
        <div ref={messagesEndRef} />
      </div>

      {/* Message Input */}
      <form onSubmit={handleSendMessage} className="p-4 border-t">
        <div className="flex space-x-2">
          <input
            type="text"
            value={newMessage}
            onChange={(e) => handleTyping(e.target.value)}
            placeholder="Type a message..."
            className="flex-1 px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent text-sm"
            disabled={sendMessageMutation.isLoading || !isConnected}
          />
          <button
            type="submit"
            disabled={!newMessage.trim() || sendMessageMutation.isLoading}
            className="bg-primary-600 text-white p-2 rounded-lg hover:bg-primary-700 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <Send className="h-4 w-4" />
          </button>
        </div>
      </form>
    </div>
  );
}