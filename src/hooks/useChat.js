import { useState, useEffect, useRef } from 'react';

const useChat = () => {
  // Chat modal state
  const [isChatModalOpen, setIsChatModalOpen] = useState(false);
  const [isSplitScreen, setIsSplitScreen] = useState(false);
  const [selectedChatUsers, setSelectedChatUsers] = useState([]);
  const [activeChatUser, setActiveChatUser] = useState(null);
  const [chatTarget, setChatTarget] = useState(null);
  const [chatMessage, setChatMessage] = useState('');
  const [chatAttachments, setChatAttachments] = useState([]);
  const [chatHistory, setChatHistory] = useState([]);
  const fileInputRef = useRef(null);
  const chatMessagesEndRef = useRef(null);
  const chatHistoryRef = useRef([]);

  // Group chat states
  const [isGroupMode, setIsGroupMode] = useState(false);
  const [selectedGroupContacts, setSelectedGroupContacts] = useState([]);
  const [groupChats, setGroupChats] = useState([]);
  const [activeGroupChat, setActiveGroupChat] = useState(null);
  const [showGroupMembersModal, setShowGroupMembersModal] = useState(false);
  const [groupToManage, setGroupToManage] = useState(null);
  const [newMemberCandidates, setNewMemberCandidates] = useState([]);
  // Confirmation modal state for member removal
  const [showRemoveConfirm, setShowRemoveConfirm] = useState(false);
  const [memberPendingRemoval, setMemberPendingRemoval] = useState(null);

  // ==================== LOAD PERSISTED CHAT DATA ====================
  useEffect(() => {
    const persistedSelectedChats = localStorage.getItem('selectedChatUsers');
    if (persistedSelectedChats) {
      try {
        setSelectedChatUsers(JSON.parse(persistedSelectedChats));
      } catch (error) {
        console.error('Error loading persisted chat users:', error);
      }
    }

    const persistedGroupChats = localStorage.getItem('groupChats');
    if (persistedGroupChats) {
      try {
        const groups = JSON.parse(persistedGroupChats);
        setGroupChats(groups);

        // Restore active group chat if exists
        const persistedActiveGroupChat = localStorage.getItem('activeGroupChat');
        if (persistedActiveGroupChat) {
          try {
            const activeGroup = JSON.parse(persistedActiveGroupChat);
            const foundGroup = groups.find(g => g.id === activeGroup.id);
            if (foundGroup) {
              setActiveGroupChat(foundGroup);
            }
          } catch (error) {
            console.error('Error loading active group chat:', error);
          }
        }
      } catch (error) {
        console.error('Error loading persisted group chats:', error);
      }
    }

    // Restore split screen state - do this after groupChats are loaded
    const persistedSplitScreen = localStorage.getItem('isSplitScreen');
    if (persistedSplitScreen === 'true') {
      // Restore chat target first (could be user or group)
      const persistedChatTarget = localStorage.getItem('chatTarget');
      if (persistedChatTarget) {
        try {
          const chatTargetData = JSON.parse(persistedChatTarget);
          setChatTarget(chatTargetData);

          // Check if it's a group chat by checking if it matches a group
          const persistedGroupChats = localStorage.getItem('groupChats');
          let foundGroup = null;
          if (persistedGroupChats) {
            try {
              const groups = JSON.parse(persistedGroupChats);
              foundGroup = groups.find(g => g.id === chatTargetData.id);
            } catch (error) {
              console.error('Error parsing group chats for restoration:', error);
            }
          }

          if (foundGroup) {
            // It's a group chat
            setActiveGroupChat(foundGroup);
            setChatHistory(foundGroup.messages || []);
            setActiveChatUser(null);
          } else {
            // It's an individual chat
            // Restore active chat user
            const persistedActiveChatUser = localStorage.getItem('activeChatUser');
            if (persistedActiveChatUser) {
              try {
                const activeUser = JSON.parse(persistedActiveChatUser);
                setActiveChatUser(activeUser);
                setActiveGroupChat(null);

                // Ensure user is in selectedChatUsers
                const persistedSelectedChats = localStorage.getItem('selectedChatUsers');
                const currentSelected = persistedSelectedChats ? JSON.parse(persistedSelectedChats) : [];
                const userExists = currentSelected.find(u => u.id === activeUser.id);
                if (!userExists) {
                  const updated = [...currentSelected, activeUser];
                  setSelectedChatUsers(updated);
                  // Don't set localStorage here as it will be saved by useEffect
                }
              } catch (error) {
                console.error('Error loading active chat user:', error);
              }
            }

            // Load chat history for individual chat from localStorage
            if (chatTargetData.id) {
              const chatKey = `chat_${chatTargetData.id}`;
              const savedChat = localStorage.getItem(chatKey);
              if (savedChat) {
                try {
                  setChatHistory(JSON.parse(savedChat));
                } catch (error) {
                  console.error('Error loading chat history:', error);
                  setChatHistory([]);
                }
              } else {
                setChatHistory([]);
              }
            }
          }
        } catch (error) {
          console.error('Error loading chat target:', error);
        }
      }

      // Set split screen to true after restoring all data
      setIsSplitScreen(true);
    }
  }, []);

  // ==================== SAVE CHAT DATA TO LOCAL STORAGE ====================
  useEffect(() => {
    localStorage.setItem('selectedChatUsers', JSON.stringify(selectedChatUsers));
  }, [selectedChatUsers]);

  useEffect(() => {
    localStorage.setItem('groupChats', JSON.stringify(groupChats));
  }, [groupChats]);

  // Persist split screen state
  useEffect(() => {
    localStorage.setItem('isSplitScreen', isSplitScreen.toString());
  }, [isSplitScreen]);

  // Persist active chat user
  useEffect(() => {
    if (activeChatUser) {
      localStorage.setItem('activeChatUser', JSON.stringify(activeChatUser));
    } else {
      localStorage.removeItem('activeChatUser');
    }
  }, [activeChatUser]);

  // Persist chat target
  useEffect(() => {
    if (chatTarget) {
      localStorage.setItem('chatTarget', JSON.stringify(chatTarget));
    } else {
      localStorage.removeItem('chatTarget');
    }
  }, [chatTarget]);

  // Persist active group chat
  useEffect(() => {
    if (activeGroupChat) {
      localStorage.setItem('activeGroupChat', JSON.stringify(activeGroupChat));
    } else {
      localStorage.removeItem('activeGroupChat');
    }
  }, [activeGroupChat]);

  return {
    // State
    isChatModalOpen,
    setIsChatModalOpen,
    isSplitScreen,
    setIsSplitScreen,
    selectedChatUsers,
    setSelectedChatUsers,
    activeChatUser,
    setActiveChatUser,
    chatTarget,
    setChatTarget,
    chatMessage,
    setChatMessage,
    chatAttachments,
    setChatAttachments,
    chatHistory,
    setChatHistory,
    fileInputRef,
    chatMessagesEndRef,
    chatHistoryRef,
    isGroupMode,
    setIsGroupMode,
    selectedGroupContacts,
    setSelectedGroupContacts,
    groupChats,
    setGroupChats,
    activeGroupChat,
    setActiveGroupChat,
    showGroupMembersModal,
    setShowGroupMembersModal,
    groupToManage,
    setGroupToManage,
    newMemberCandidates,
    setNewMemberCandidates,
    showRemoveConfirm,
    setShowRemoveConfirm,
    memberPendingRemoval,
    setMemberPendingRemoval,
  };
};

export default useChat;