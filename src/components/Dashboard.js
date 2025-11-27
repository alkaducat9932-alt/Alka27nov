import React, { useState, useEffect, useRef, useMemo } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import CONNECTEDlogo from '../assets/CONNECTEDIN.png';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faPhone, faMobileScreenButton, faEnvelope, faLocationDot, faUser, faChevronDown, faSearch, faFlag, faDownload, faPaperPlane, faTimes, faSignOutAlt } from '@fortawesome/free-solid-svg-icons';
import { faWhatsapp } from '@fortawesome/free-brands-svg-icons';
import { FaFlag } from "react-icons/fa";
import * as XLSX from 'xlsx';


import { showToast } from '../utils/notify';
import { useAuth } from '../contexts/AuthContext';
import DataUpload from './DataUpload';

import './Dashboard.css';

// API utility function with token handling
const fetchWithAuth = async (url, options = {}) => {
  const token = localStorage.getItem('connectedin_token');
  
  const headers = {
    'Content-Type': 'application/json',
    ...options.headers,
  };

  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  const response = await fetch(url, {
    ...options,
    headers,
  });

  return response;
};

const Dashboard = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const { user, logout, activeDatasetKey } = useAuth();
  
  const [showUserMenu, setShowUserMenu] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [showDropdown, setShowDropdown] = useState(false);
  const [selectedResults, setSelectedResults] = useState([]);
  const lastResultsRef = useRef([]);
  const [hasSearched, setHasSearched] = useState(false);
  const [sqliteUsers, setSqliteUsers] = useState([]);
  const [isLoadingUsers, setIsLoadingUsers] = useState(true);
  const [loadError, setLoadError] = useState(null);

  const searchRef = useRef(null);
  const userMenuRef = useRef(null);
  const userMenuTimeoutRef = useRef(null);
  const userMenuButtonRef = useRef(null);
  const firstUserMenuItemRef = useRef(null);
  const userMenuPanelRef = useRef(null);
  const [isMobileView, setIsMobileView] = useState(window.innerWidth >= 768);



  // Flag/comment modal state
  const [isFlagModalOpen, setIsFlagModalOpen] = useState(false);
  const [flagComment, setFlagComment] = useState('');
  const [flagTarget, setFlagTarget] = useState(null);
  const [flagsByUserid, setFlagsByUserid] = useState({});

  const [isFlagFeatureEnabled] = useState(true);

  // Chat modal state
  const [showChatModal, setShowChatModal] = useState(false);
  const [selectedUserForChat, setSelectedUserForChat] = useState(null);
  const [chatThreads, setChatThreads] = useState({});
  const [newMessage, setNewMessage] = useState('');
  const [showAddMemberModal, setShowAddMemberModal] = useState(false);
  const [chatContactsList, setChatContactsList] = useState([]);
  const [selectedChatContact, setSelectedChatContact] = useState(null);
  const [groupMembers, setGroupMembers] = useState([]);
  const [showManageGroupModal, setShowManageGroupModal] = useState(false);
  const [showGroupMembersModal, setShowGroupMembersModal] = useState(false);
  const [showGroupMembersList, setShowGroupMembersList] = useState(false);
  const [groupModalMode, setGroupModalMode] = useState('create');
  const [groupBeingEdited, setGroupBeingEdited] = useState(null);
  const [showRemoveMemberConfirm, setShowRemoveMemberConfirm] = useState(false);
  const [memberToRemove, setMemberToRemove] = useState(null);
  const [isAddingMembersInView, setIsAddingMembersInView] = useState(false);
  const [attachmentFiles, setAttachmentFiles] = useState([]);
  const fileInputRefChat = useRef(null);
  const chatMessagesEndRef = useRef(null);
  const [newGroupName, setNewGroupName] = useState('');
  const [groups, setGroups] = useState([]);
  const [showAttachmentViewer, setShowAttachmentViewer] = useState(false);
  const [selectedAttachment, setSelectedAttachment] = useState(null);
  const [attachmentPreviewData, setAttachmentPreviewData] = useState(null);
  const [isParsingAttachment, setIsParsingAttachment] = useState(false);

  const scrollToBottom = () => {
    chatMessagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const getContactKey = (contact) => {
    if (!contact) return null;
    if (contact.isGroup) {
      return `group-${contact.id}`;
    }
    const identifier = contact.id || contact.userid;
    return identifier ? `user-${identifier}` : null;
  };

  const currentChatKey = getContactKey(selectedChatContact);
  const currentChatMessages = useMemo(() => {
    return currentChatKey ? chatThreads[currentChatKey] || [] : [];
  }, [currentChatKey, chatThreads]);
  
  const groupMemberIds = useMemo(() => {
    return groupMembers.map((member) => member.id || member.userid);
  }, [groupMembers]);
  
  const availableGroupMembers = useMemo(() => {
    return sqliteUsers.filter(
      (user) =>
        user.Designation !== 'State Superintendent' &&
        !groupMemberIds.includes(user.id || user.userid)
    );
  }, [sqliteUsers, groupMemberIds]);

  useEffect(() => {
    scrollToBottom();
  }, [currentChatMessages]);

  // Chat functions
  const openChatModal = (user) => {
    setSelectedUserForChat(user);
    setChatContactsList((prev) => {
      const identifier = user.id || user.userid;
      const alreadyExists = prev.some((contact) => (contact.id || contact.userid) === identifier);
      if (alreadyExists) {
        return prev;
      }
      return [...prev, user];
    });
    setSelectedChatContact(user);
    setGroupMembers([user]);
    setShowChatModal(true);
    setNewMessage('');
    setAttachmentFiles([]);
  };

  const closeChatModal = () => {
    setShowChatModal(false);
    setSelectedUserForChat(null);
    setSelectedChatContact(null);
    setNewMessage('');
    setChatContactsList([]);
    setGroupMembers([]);
    setAttachmentFiles([]);
  };

  const createGroup = () => {
    const trimmedName = newGroupName.trim();
    if (!trimmedName) {
      showToast('Please enter a group name', 'warning');
      return;
    }
    if (groupMembers.length < 2) {
      showToast('Add at least 2 members to create a group', 'warning');
      return;
    }

    if (groupModalMode === 'edit' && groupBeingEdited) {
      setGroups((prev) =>
        prev.map((group) =>
          group.id === groupBeingEdited.id
            ? { ...group, name: trimmedName, members: groupMembers }
            : group
        )
      );
      showToast('Group updated successfully!', 'success');
    } else {
      const newGroup = {
        id: Date.now(),
        name: trimmedName,
        members: groupMembers,
        createdAt: new Date().toISOString(),
        isGroup: true
      };
      setGroups((prev) => [...prev, newGroup]);
      setChatThreads((prev) => ({
        ...prev,
        [`group-${newGroup.id}`]: []
      }));
      setSelectedChatContact(newGroup);
      setShowChatModal(true);
      showToast('Group created successfully!', 'success');
    }

    setShowManageGroupModal(false);
    setGroupModalMode('create');
    setGroupBeingEdited(null);
    setGroupMembers([]);
    setNewGroupName('');
  };

  const handleAddMemberToGroup = (member) => {
    const memberId = member.id || member.userid;
    const alreadyExists = groupMembers.find(m => (m.id || m.userid) === memberId);
    
    if (alreadyExists) {
      showToast('User already in group', 'warning');
      return;
    }
    
    setGroupMembers(prev => [...prev, member]);
    showToast(`${member.FirstName} added to group!`, 'success');
  };

  const openGroupModal = (mode = 'create', group = null) => {
    setGroupModalMode(mode);
    if (mode === 'edit' && group) {
      setGroupBeingEdited(group);
      setNewGroupName(group.name || '');
      setGroupMembers(group.members || []);
    } else {
      setGroupBeingEdited(null);
      setNewGroupName('');
      if (selectedChatContact && !selectedChatContact.isGroup) {
        setGroupMembers([selectedChatContact]);
      } else {
        setGroupMembers([]);
      }
    }
    setShowManageGroupModal(true);
  };

  const closeGroupModal = () => {
    setShowManageGroupModal(false);
    setGroupModalMode('create');
    setGroupBeingEdited(null);
    setGroupMembers([]);
    setNewGroupName('');
  };

  const handleSelectGroup = (groupId) => {
    const group = groups.find((g) => g.id === groupId);
    if (group) {
      setSelectedChatContact({ ...group, isGroup: true });
    }
  };

  const handleRemoveMemberClick = (member) => {
    setMemberToRemove(member);
    setShowRemoveMemberConfirm(true);
  };

  const confirmRemoveMember = () => {
    if (memberToRemove) {
      if (selectedChatContact?.isGroup) {
        const groupId = selectedChatContact.id;
        const memberId = memberToRemove.id || memberToRemove.userid;

        setGroups(prev => prev.map(group =>
          group.id === groupId
            ? { ...group, members: group.members.filter(m => (m.id || m.userid) !== memberId) }
            : group
        ));

        setSelectedChatContact(prev => ({
          ...prev,
          members: prev.members.filter(m => (m.id || m.userid) !== memberId)
        }));
      }
      
      const memberId = memberToRemove.id || memberToRemove.userid;
      setGroupMembers(prev => prev.filter(m => (m.id || m.userid) !== memberId));
      setShowRemoveMemberConfirm(false);
      showToast(`${memberToRemove.FirstName} removed from group`, 'info');
      setMemberToRemove(null);
    }
  };

  const cancelRemoveMember = () => {
    setShowRemoveMemberConfirm(false);
    setMemberToRemove(null);
  };

  const handleRemoveMemberFromView = (member) => {
    if (!selectedChatContact?.isGroup) return;

    const groupId = selectedChatContact.id;
    const memberId = member.id || member.userid;

    // Update the groups state
    setGroups(prev => prev.map(group =>
      group.id === groupId
        ? { ...group, members: group.members.filter(m => (m.id || m.userid) !== memberId) }
        : group
    ));

    // Update selectedChatContact if it's the current group
    if (selectedChatContact.id === groupId) {
      setSelectedChatContact(prev => ({
        ...prev,
        members: prev.members.filter(m => (m.id || m.userid) !== memberId)
      }));
    }

    // Show toast message
    showToast(`${member.FirstName} removed from group`, 'info');
  };

  const handleAddMemberInView = (user) => {
    if (!selectedChatContact?.isGroup) return;

    const groupId = selectedChatContact.id;
    const userId = user.id || user.userid;
    const alreadyExists = selectedChatContact.members.some(m => (m.id || m.userid) === userId);
    
    if (alreadyExists) {
      showToast('User already in group', 'warning');
      return;
    }

    const updatedMembers = [...selectedChatContact.members, user];

    setGroups(prev => prev.map(group =>
      group.id === groupId
        ? { ...group, members: updatedMembers }
        : group
    ));

    setSelectedChatContact(prev => ({
      ...prev,
      members: updatedMembers
    }));

    setGroupMembers(updatedMembers);
    showToast(`${user.FirstName} added to group`, 'success');
  };

  const handleAttachmentClick = () => {
    fileInputRefChat.current?.click();
  };

  const handleFileSelect = (e) => {
    const files = Array.from(e.target.files || []);
    setAttachmentFiles(prev => [...prev, ...files]);
    if (fileInputRefChat.current) {
      fileInputRefChat.current.value = '';
    }
  };

  const removeAttachment = (index) => {
    setAttachmentFiles(prev => prev.filter((_, i) => i !== index));
  };

  const sendMessageWithAttachments = () => {
    if (!selectedChatContact) return;
    const trimmed = newMessage.trim();
    if (!trimmed && attachmentFiles.length === 0) return;
    const key = getContactKey(selectedChatContact);
    if (!key) return;
    const message = {
      id: Date.now(),
      text: trimmed,
      timestamp: new Date(),
      isOwn: true,
      attachments: attachmentFiles.map(f => ({ 
        name: f.name, 
        size: f.size,
        file: f
      }))
    };
    setChatThreads((prev) => ({
      ...prev,
      [key]: [...(prev[key] || []), message]
    }));
    setNewMessage('');
    setAttachmentFiles([]);
  };

  const handleAttachmentOpen = async (attachment) => {
    setSelectedAttachment(attachment);
    setShowAttachmentViewer(true);
    setAttachmentPreviewData(null);
    setIsParsingAttachment(true);

    try {
      if (attachment.file) {
        const fileName = attachment.name.toLowerCase();
        
        if (fileName.endsWith('.xlsx') || fileName.endsWith('.xls')) {
          const arrayBuffer = await attachment.file.arrayBuffer();
          const workbook = XLSX.read(arrayBuffer, { type: 'array' });
          const sheetName = workbook.SheetNames[0];
          const worksheet = workbook.Sheets[sheetName];
          const data = XLSX.utils.sheet_to_json(worksheet);
          setAttachmentPreviewData({
            type: 'table',
            data: data,
            sheetName: sheetName
          });
        } else if (fileName.endsWith('.csv')) {
          const text = await attachment.file.text();
          const rows = text.split('\n').filter(row => row.trim());
          const headers = rows[0].split(',').map(h => h.trim());
          const data = rows.slice(1).map(row => {
            const values = row.split(',');
            return headers.reduce((obj, header, idx) => {
              obj[header] = values[idx] ? values[idx].trim() : '';
              return obj;
            }, {});
          });
          setAttachmentPreviewData({
            type: 'table',
            data: data,
            sheetName: 'CSV Data'
          });
        } else if (fileName.endsWith('.pdf') || fileName.endsWith('.txt') || fileName.endsWith('.json')) {
          const url = URL.createObjectURL(attachment.file);
          if (fileName.endsWith('.pdf')) {
            setAttachmentPreviewData({
              type: 'pdf',
              url: url
            });
          } else if (fileName.endsWith('.txt') || fileName.endsWith('.json')) {
            const text = await attachment.file.text();
            setAttachmentPreviewData({
              type: 'text-file',
              content: text
            });
          }
        } else {
          setAttachmentPreviewData({
            type: 'text',
            message: 'File preview not available for this file type. Click Download to open.'
          });
        }
      }
    } catch (error) {
      console.error('Error parsing file:', error);
      setAttachmentPreviewData({
        type: 'text',
        message: 'Error reading file content'
      });
    } finally {
      setIsParsingAttachment(false);
    }
  };

  const handleDownloadAttachment = (attachment) => {
    if (attachment.file) {
      const url = URL.createObjectURL(attachment.file);
      const a = document.createElement('a');
      a.href = url;
      a.download = attachment.name;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    }
  };

  const closeAttachmentViewer = () => {
    setShowAttachmentViewer(false);
    setSelectedAttachment(null);
    setAttachmentPreviewData(null);
  };

  // ==================== AUTHENTICATION CHECK ====================
  useEffect(() => {
    console.log('🔐 Authentication Check:', { user, location });
    
    // If no user, redirect to login
    if (!user) {
      console.log('❌ No user found, redirecting to login...');
      navigate('/', { replace: true });
      return;
    }
    
    console.log('✅ User authenticated:', user);
  }, [user, navigate, location]);

  // ==================== FIXED: LOAD SQLITE USERS WITH TOKEN ====================
  useEffect(() => {
    // Don't load users if no user is authenticated
    if (!user) {
      console.log('⏸️ Skipping user load - no authenticated user');
      setIsLoadingUsers(false);
      return;
    }

    const loadSqliteUsers = async () => {
      try {
        console.log('📥 Loading users from SQLite database...');
        
        // Get the JWT token from localStorage
        const token = localStorage.getItem('connectedin_token');
        console.log('🔐 Token from localStorage:', token ? 'Exists' : 'Missing');
        
        if (!token) {
          throw new Error('No authentication token found. Please login again.');
        }

        // Use the client key from AuthContext or default
        const clientKey = activeDatasetKey || 'users1key';
        console.log(`🔍 Loading users for client key: ${clientKey}`);

        // Use the fetchWithAuth utility - load ALL users for search functionality
        const response = await fetchWithAuth(`http://localhost:5050/api/all-users`);

        console.log('📡 API Response status:', response.status);

        if (response.status === 401) {
          // Token is invalid or expired
          console.log('❌ Token is invalid or expired');
          localStorage.removeItem('connectedin_token');
          localStorage.removeItem('connectedin_user');
          localStorage.removeItem('activeDatasetKey');
          throw new Error('Authentication expired. Please login again.');
        }

        if (!response.ok) {
          if (response.status === 404) {
            throw new Error(`API endpoint not found: /api/users/${clientKey}. Please check backend server.`);
          }
          throw new Error(`Server error: ${response.status} ${response.statusText}`);
        }

        const result = await response.json();
        console.log('✅ SQLite users loaded successfully:', result);

        if (result.success && result.users) {
          setSqliteUsers(result.users || []);

          // Load flags from database for each user
          const flagsMap = {};
          result.users.forEach(u => {
            if (u.FlagComment) {
              try {
                const parsedFlags = JSON.parse(u.FlagComment);
                if (Array.isArray(parsedFlags)) {
                  flagsMap[u.id] = parsedFlags;
                }
              } catch (error) {
                console.warn(`Failed to parse FlagComment for user ${u.id}:`, error);
              }
            }
          });
          setFlagsByUserid(flagsMap);

          setLoadError(null);
          console.log(`✅ Loaded ${result.users.length} users for client: ${clientKey}`);
          console.log(`✅ Loaded flags for ${Object.keys(flagsMap).length} users`);
        } else {
          throw new Error(result.error || 'Invalid response format from server');
        }
        
      } catch (error) {
        console.error('❌ Error loading SQLite users:', error);
        setLoadError(error.message || 'Failed to load user data from database');
        showToast('Error', error.message, 'error', 5000);
        
        // Set empty array to prevent further errors
        setSqliteUsers([]);
      } finally {
        setIsLoadingUsers(false);
      }
    };

    loadSqliteUsers();
  }, [activeDatasetKey, user]);

  // ==================== DEBUG EFFECTS ====================
  useEffect(() => {
    console.log("🔍 DASHBOARD DEBUG:");
    console.log("User:", user);
    console.log("isLoadingUsers:", isLoadingUsers);
    console.log("loadError:", loadError);
    console.log("SQLite users count:", sqliteUsers.length);
    console.log("Active dataset key:", activeDatasetKey);
    
    // Check if token exists
    const token = localStorage.getItem('connectedin_token');
    console.log("JWT Token exists:", !!token);
    if (token) {
      console.log("Token preview:", token.substring(0, 20) + '...');
    }
  }, [user, isLoadingUsers, loadError, sqliteUsers, activeDatasetKey]);

  // ==================== WINDOW RESIZE HANDLER ====================
  useEffect(() => {
    const handleResize = () => {
      setIsMobileView(window.innerWidth >= 768);
    };
    
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  useEffect(() => {
    if (selectedChatContact?.isGroup) {
      const latestGroup = groups.find((g) => g.id === selectedChatContact.id);
      if (!latestGroup) {
        setSelectedChatContact(null);
        return;
      }
      const latestCount = latestGroup.members?.length || 0;
      const selectedCount = selectedChatContact.members?.length || 0;
      if (latestGroup.name !== selectedChatContact.name || latestCount !== selectedCount) {
        setSelectedChatContact({ ...latestGroup, isGroup: true });
      }
    }
  }, [groups, selectedChatContact]);

  // ==================== CLICK OUTSIDE HANDLERS ====================
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (searchRef.current && !searchRef.current.contains(event.target)) {
        setShowDropdown(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleLogout = async () => {
    const logoutMessage = `Goodbye, ${user?.FirstName} ${user?.LastName || ''}\n${user?.Designation || ''}\n${user?.County || ''}\nThank you for using CONNECTEDIN Portal`;
    showToast('Logout CONNECTEDIN', logoutMessage, 'info', 5000);

    // Clear all localStorage items
    localStorage.removeItem('connectedin_token');
    localStorage.removeItem('connectedin_user');
    localStorage.removeItem('activeDatasetKey');

    setTimeout(async () => {
      await logout();
      navigate('/', { replace: true });
    }, 1500);
  };

  // ==================== USER MENU HANDLERS ====================
  const handleUserMenuClick = () => {
    setShowUserMenu(!showUserMenu);
  };

  const handleUserMenuMouseEnter = () => {
    if (userMenuTimeoutRef.current) {
      clearTimeout(userMenuTimeoutRef.current);
    }
    setShowUserMenu(true);
  };

  const handleUserMenuMouseLeave = () => {
    userMenuTimeoutRef.current = setTimeout(() => {
      setShowUserMenu(false);
    }, 300);
  };

  // ==================== DATA MANAGE HANDLER ====================
  const [showDataUpload, setShowDataUpload] = useState(false);

  const handleDataManage = () => {
    console.log('📊 Data Manage clicked by user:', user?.Email);
    setShowDataUpload(true);
  };

  const handleCloseDataUpload = () => {
    setShowDataUpload(false);
  };

  const handleOpenClientMaster = () => {
    navigate('/client-master');
  };



  // ==================== SEARCH FUNCTIONS ====================
  const performSearch = (query) => {
    if (query.length < 1) {
      setSearchResults([]);
      setShowDropdown(false);
      return;
    }

    console.log('🔍 Performing search on SQLite dataset:', sqliteUsers.length, 'users');

    const results = sqliteUsers.filter(u => {
      if (!u) return false;
      
      // Exclude users with "State Superintendent" designation from search results
      if (u.Designation === "State Superintendent") {
        return false;
      }
      // Exclude any Master Admin (Group "A") from being searched by others
      if (u.Group && u.Group === 'A') {
        return false;
      }
      
      const searchTerm = query.toLowerCase();
      const fullName = `${u.FirstName || ''} ${u.LastName || ''}`.toLowerCase();
      return (
        (u.SchoolName || '').toLowerCase().includes(searchTerm) ||
        fullName.includes(searchTerm) ||
        (u.FirstName || '').toLowerCase().includes(searchTerm) ||
        (u.LastName || '').toLowerCase().includes(searchTerm) ||
        (u.County || '').toLowerCase().includes(searchTerm)
      );
    });

    setSearchResults(results);
    setShowDropdown(true);
  };

  const handleSearchChange = (e) => {
    const query = e.target.value;
    setSearchQuery(query);
    performSearch(query);
    
    if (!query.trim()) {
      setShowDropdown(false);
      setHasSearched(false);
      setSelectedResults([]);
      return;
    }
  };

  const handleSearchClick = () => {
    setHasSearched(true);
    setSelectedResults(searchResults);
    lastResultsRef.current = searchResults;
    setShowDropdown(false);
  };

  const handleDropdownSelect = (selectedUser) => {
    setHasSearched(true);
    setSelectedResults([selectedUser]);
    setShowDropdown(false);
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter') {
      handleSearchClick();
    }
  };

  const handleBackToHome = () => {
    setHasSearched(false);
    setSearchQuery('');
    setSearchResults([]);
    setSelectedResults([]);
    setShowDropdown(false);
  };

  const isMasterAdmin = user?.Designation === 'MasterAdmin' || user?.Group === 'A';

  // ==================== RETRY LOADING FUNCTION ====================
  const handleRetryLoad = async () => {
    console.log('🔄 Retrying user data load...');
    setLoadError(null);
    setIsLoadingUsers(true);
    
    // Get fresh token and retry
    const token = localStorage.getItem('connectedin_token');
    console.log('🔄 Retry token:', token ? 'Exists' : 'Missing');
    
    if (!token) {
      setLoadError('No authentication token found. Please login again.');
      setIsLoadingUsers(false);
      showToast('Error', 'Please login again', 'error', 3000);
      setTimeout(() => {
        navigate('/', { replace: true });
      }, 2000);
      return;
    }

    try {
      const clientKey = activeDatasetKey || 'users1key';
      console.log(`🔄 Retrying load for client: ${clientKey}`);
      
      const response = await fetchWithAuth(`http://localhost:5050/api/users/${clientKey}`);
      
      console.log('🔄 Retry response status:', response.status);
      
      if (response.status === 401) {
        localStorage.removeItem('connectedin_token');
        localStorage.removeItem('connectedin_user');
        localStorage.removeItem('activeDatasetKey');
        throw new Error('Authentication expired. Please login again.');
      }
      
      if (!response.ok) {
        throw new Error(`Server returned ${response.status}: ${response.statusText}`);
      }
      
      const result = await response.json();
      
      if (result.success && result.users) {
        setSqliteUsers(result.users || []);
        setLoadError(null);
        console.log(`✅ Retry successful: Loaded ${result.users.length} users`);
        showToast('Success', 'Data loaded successfully', 'success', 2000);
      } else {
        throw new Error(result.error || 'Invalid response format');
      }
      
    } catch (error) {
      console.error('❌ Retry failed:', error);
      setLoadError(error.message);
      showToast('Error', error.message, 'error', 5000);
    } finally {
      setIsLoadingUsers(false);
    }
  };



  // ==================== FLAG FUNCTIONS ====================
  const openFlagModal = (targetUser) => {
    setFlagTarget(targetUser);
    setFlagComment('');
    setIsFlagModalOpen(true);
  };

  const closeFlagModal = () => {
    setIsFlagModalOpen(false);
    setFlagTarget(null);
    setFlagComment('');
  };

  const handleSubmitFlag = async () => {
    if (!flagComment.trim()) {
      showToast('Error', 'Please enter a comment', 'error', 3000);
      return;
    }

    if (!flagTarget) {
      showToast('Error', 'No user selected', 'error', 3000);
      return;
    }

    const newFlag = {
      comment: flagComment,
      timestamp: new Date().toISOString(),
      flaggedBy: user ? `${user.FirstName} ${user.LastName}` : 'Unknown'
    };

    // Update local state first for immediate UI feedback
    const updatedFlags = [...(flagsByUserid[flagTarget.id] || []), newFlag];
    setFlagsByUserid(prev => ({
      ...prev,
      [flagTarget.id]: updatedFlags
    }));

    try {
      // Save to database
      const response = await fetchWithAuth('http://localhost:5050/api/save-flags', {
        method: 'POST',
        body: JSON.stringify({
          userid: flagTarget.id,
          flags: updatedFlags
        })
      });

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result.error || 'Failed to save comment to database');
      }

      showToast('Success', 'Comment saved successfully', 'success', 2000);
      closeFlagModal();
    } catch (error) {
      console.error('Error saving flag to database:', error);

      // Revert local state on error
      setFlagsByUserid(prev => ({
        ...prev,
        [flagTarget.id]: prev[flagTarget.id]?.filter(f => f !== newFlag) || []
      }));

      showToast('Error', 'Failed to save comment: ' + error.message, 'error', 5000);
    }
  };

  const handleEmailClick = (email, subject, body, userId) => {
    const mailtoLink = `mailto:${email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
    window.open(mailtoLink, '_blank');
  };

  const handleSMSClick = (phoneNumber) => {
    if (phoneNumber) {
      const smsLink = `sms:${phoneNumber.replace(/\D/g, '')}`;
      window.open(smsLink, '_blank');
    } else {
      showToast('Phone number not available', 'error');
    }
  };

  const handleCallOffice = (officeNumber) => {
    if (officeNumber) {
      const telLink = `tel:${officeNumber.replace(/\D/g, '')}`;
      window.open(telLink, '_blank');
    } else {
      showToast('Office number not available', 'error');
    }
  };

  const handleCallMobile = (mobileNumber) => {
    if (mobileNumber) {
      const telLink = `tel:${mobileNumber.replace(/\D/g, '')}`;
      window.open(telLink, '_blank');
    } else {
      showToast('Mobile number not available', 'error');
    }
  };

  // ==================== COMPACT USER CARD RENDER ====================
  const renderUserCard = (u) => {
  const flags = flagsByUserid[u.id] || [];

  return (
    <div key={u.id || u.userid} className="compact-user-card">
      {/* Compact Header */}
      <div className="compact-card-header">
        <div className="compact-avatar">
          {u.FirstName?.[0]}{u.LastName?.[0]}
        </div>
        <div className="compact-user-info">
          <h3 className="compact-user-name">{u.FirstName} {u.LastName}</h3>
          <div className="compact-user-badges">
            <span className="compact-badge user">USER</span>
            {u.Designation && (
              <span className="compact-badge designation">{u.Designation}</span>
            )}
          </div>
        </div>
        {/* Add Chat and Flag Icons */}
        <div className="compact-action-icons">
          <button
            className="compact-icon-btn chat-btn"
            onClick={() => openChatModal(u)}
            title="Start chat"
          >
            💬
          </button>
          <button
            className={`compact-icon-btn flag-btn ${flags.length > 0 ? 'flagged' : ''}`}
            onClick={() => openFlagModal(u)}
            title="Add comment"
          >
            <FaFlag />
          </button>
        </div>
      </div>

      {/* Compact Contact Info */}
      <div className="compact-contact-info">
        {u.OfficeNo && (
          <div className="compact-contact-item">
            <FontAwesomeIcon icon={faPhone} className="compact-contact-icon" />
            <div className="compact-contact-details">
              <span className="compact-contact-label">OFFICE</span>
              <span className="compact-contact-value">{u.OfficeNo}</span>
            </div>
          </div>
        )}

        {u.MobileNo && (
          <div className="compact-contact-item">
            <FontAwesomeIcon icon={faMobileScreenButton} className="compact-contact-icon" />
            <div className="compact-contact-details">
              <span className="compact-contact-label">MOBILE</span>
              <span className="compact-contact-value">{u.MobileNo}</span>
            </div>
            {/* WhatsApp Icon */}
            <button
              className="compact-whatsapp-icon"
              onClick={() => window.open(`https://wa.me/${u.MobileNo.replace(/\D/g, '')}`, '_blank')}
              title="Open WhatsApp"
            >
              <FontAwesomeIcon icon={faWhatsapp} />
            </button>
            {isMobileView && (
              <button
                className="compact-action-btn map mobile-map-btn"
                onClick={() => {
                  const latitude = u[' latitude'] || u.latitude;
                  const longitude = u.longitude;
                  const schoolLocation = u['school location'] || u.school_location;

                  if (latitude && longitude) {
                    const lat = parseFloat(latitude);
                    const lng = parseFloat(longitude);
                    window.open(`https://www.google.com/maps?q=${lat},${lng}`, '_blank');
                  } else {
                    const locationQuery = schoolLocation || u.SchoolName || `${u.FirstName} ${u.LastName}`;
                    window.open(`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(locationQuery)}`, '_blank');
                  }
                }}
                title="Open location in maps"
              >
                <FontAwesomeIcon icon={faLocationDot} className="map-icon" />
              </button>
            )}
          </div>
        )}

        {u.Email && (
          <div className="compact-contact-item">
            <FontAwesomeIcon icon={faEnvelope} className="compact-contact-icon" />
            <div className="compact-contact-details">
              <span className="compact-contact-label">EMAIL</span>
              <span className="compact-contact-value">{u.Email}</span>
            </div>
          </div>
        )}
      </div>

      {/* Compact Action Buttons */}
      <div className="compact-actions">
        <div className="communication-buttons">
          <button
            className="compact-action-btn email"
            onClick={() => window.open(`mailto:${u.Email}`, '_blank')}
          >
            EMAIL
          </button>
          {u.MobileNo && (
            <button
              className="compact-action-btn sms"
              onClick={() => window.open(`sms:${u.MobileNo}`, '_blank')}
            >
              SMS
            </button>
          )}
          {u.MobileNo && (
            <button
              className="compact-action-btn whatsapp"
              onClick={() => window.open(`https://wa.me/${u.MobileNo.replace(/\D/g, '')}`, '_blank')}
            >
              WHATSAPP
            </button>
          )}
        </div>
      </div>

      {/* Compact Footer */}
      <div className="compact-footer">
        <span className="compact-last-updated">Last Updated On: September 3, 2025</span>
        {/* Display flags if any */}
        {flags.length > 0 && (
          <div className="card-flags">
            {flags.map((flag, index) => (
              <div key={index} className="flag-item">
                <FaFlag className="flag-icon" />
                <span className="flag-comment">{flag.comment}</span>
                <span className="flag-timestamp">{new Date(flag.timestamp).toLocaleDateString()}</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

  // ==================== RENDER LOGIC ====================

  // Show loading only briefly - if no user after a moment, redirect
  if (!user) {
    return (
      <div className="loading-container">
        <div className="loading-spinner">Checking authentication...</div>
      </div>
    );
  }

  // Show loading while fetching SQLite users
  if (isLoadingUsers) {
    return (
      <div className="loading-container">
        <div className="loading-spinner">Loading user data...</div>
        <p>Loading database records for {user.FirstName}...</p>
      </div>
    );
  }

  // Show error state if user data failed to load
  if (loadError) {
    return (
      <div className="loading-container">
        <div className="error-message">
          <h2>Error Loading Data</h2>
          <p>{loadError}</p>
          <p>Please check if the backend server is running on port 5050.</p>
          <div style={{ marginTop: '20px' }}>
            <button 
              onClick={handleRetryLoad} 
              style={{ marginRight: '10px', padding: '10px 20px', cursor: 'pointer' }}
            >
              Retry
            </button>
            <button 
              onClick={handleLogout} 
              style={{ padding: '10px 20px', cursor: 'pointer' }}
            >
              Back to Login
            </button>
          </div>
          <div style={{ marginTop: '10px', fontSize: '12px', color: '#666' }}>
            <p>Debug Info:</p>
            <p>User: {user?.FirstName} {user?.LastName}</p>
            <p>Dataset Key: {activeDatasetKey || 'users1key'}</p>
            <p>Backend: http://localhost:5050</p>
            <p>Token: {localStorage.getItem('connectedin_token') ? 'Exists' : 'Missing'}</p>
          </div>
        </div>
      </div>
    );
  }

  // ==================== MAIN DASHBOARD RENDER ====================
  return (
    <>
      <div className={`dashboard-container ${isMobileView ? 'dashboard-layout--desktop' : 'dashboard-layout--mobile'}`}> 

        <nav className="navbar">
          <div className="nav-left">
            <div className="logo">
              <button
                type="button"
                className="logo-link"
                aria-label="Go to home"
                onClick={handleBackToHome}
              >
                <img src={CONNECTEDlogo} alt="CONNECTEDIN Logo" className="logo-image" title="CONNECTEDIN Logo"/>
              </button>
            </div>
          </div>

          {!showChatModal && (
            <div className="nav-center">
              <span className="demo-version-text">*Demo Version*</span>
            </div>
          )}
          
          <div className="nav-right">
            {/* Microsoft Teams button */}
            <button
              type="button"
              className="teams-btn"
              aria-label="Open Microsoft Teams"
              title="Open Microsoft Teams"
              onClick={() => window.open('https://teams.microsoft.com/', '_blank', 'noopener,noreferrer')}
              style={{
                display:'inline-flex', alignItems:'center', justifyContent:'center',
                width: 36, height: 36, borderRadius: '50%', marginRight: 12,
                border: 'none', background: 'transparent', cursor: 'pointer'
              }}
            >
              <svg width="50" height="50" viewBox="0 0 48 48" aria-hidden="true">
                <defs>
                  <linearGradient id="tmsA" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor="#6264A7"/>
                    <stop offset="100%" stopColor="#464775"/>
                  </linearGradient>
                </defs>
                <rect x="10" y="14" width="26" height="20" rx="4" fill="url(#tmsA)"/>
                <rect x="6" y="18" width="12" height="12" rx="2" fill="#7B83EB"/>
                <circle cx="36.5" cy="16.5" r="5.5" fill="#7B83EB"/>
                <path fill="#fff" d="M14.5 27.5v-6h2v-2h-6v2h2v6h2z"/>
              </svg>
            </button>
            
            {/* User Menu */}
            <div 
              className="user-menu-container" 
              ref={userMenuRef}
              onMouseEnter={handleUserMenuMouseEnter}
              onMouseLeave={handleUserMenuMouseLeave}
            >
              <button 
                type="button" 
                className="user-info" 
                aria-haspopup="menu" 
                aria-expanded={showUserMenu}
                aria-controls="user-menu-dropdown" 
                aria-label="Open user profile menu"
                onClick={handleUserMenuClick}
              >
                <div className="user-avatar" aria-hidden="true">
                  {user?.FirstName?.[0]}{user?.LastName?.[0]}
                </div>
                <FontAwesomeIcon 
                  icon={faChevronDown} 
                  className={`dropdown-chevron ${showUserMenu ? 'rotated' : ''}`}
                />
              </button>
              
              {showUserMenu && (
                <div className="user-dropdown" id="user-menu-dropdown">
                  <div className="user-details-row">
                    <span className="user-name">{user.FirstName} {user.LastName}</span>
                    {user.Designation && <span className="user-designation">{user.Designation}</span>}
                    {user.County && <span className="user-county">{user.County}</span>}
                  </div>
                  {/* Create Client Button - Only show for super admin email */}
                  {user.Email === 'superadmin@gmail.com' && (
                    <button
                      className="enhanced-client-master-btn"
                      onClick={handleOpenClientMaster}
                    >
                      <FontAwesomeIcon icon={faUser} className="client-master-icon" />
                      Client Master
                    </button>
                  )}

                  {/* Data Manage Button - Only show for Master Admin */}
                  {user.Email === 'Master.admin@masterapplabs.com' && (
                    <button
                      className="enhanced-config-btn"
                      onClick={handleDataManage}
                    >
                      <FontAwesomeIcon icon={faDownload} className="config-btn" />
                      Data Management
                    </button>
                  )}

                  {/* Red Logout Button with White Text */}
                  <button
                    className="enhanced-logout-btn"
                    onClick={handleLogout}
                  >
                    <FontAwesomeIcon icon={faSignOutAlt} className="logout-icon" />
                    Logout
                  </button>
                </div>
              )}
            </div>
          </div>
        </nav>
        
        <main className="dashboard-content">

          {/* ALWAYS SHOW SEARCH SECTION */}
          <div className='search-section-wpr welcome-search'>
            {/* Welcome Message - only show when no search has been performed */}
            {!hasSearched && (
              <div className="welcome-message">
                <h1>Welcome, {user.FirstName} {user.LastName}</h1>
                <div className="welcome-subtitle">
                  {user.Designation && (
                    <p className="designation-line">{user.Designation}</p>
                  )}
                  {user.Designation === 'Principal' && user.SchoolName && (
                    <p className="location-line">{user.SchoolName}</p>
                  )}
                  {user.Designation === 'Superintendent' && user.County && (
                    <p className="location-line">{user.County}</p>
                  )}
                  {user.Designation === 'State Superintendent' && (
                    <p className="location-line">Georgia Department of Education</p>
                  )}
                  {user.Designation && !['Principal', 'Superintendent', 'State Superintendent'].includes(user.Designation) && (
                    <p className="location-line">{user.SchoolName || user.County}</p>
                  )}
                </div>
              </div>
            )}

            {/* Search Section - ALWAYS VISIBLE */}
            <div className="search-section">
              <div className="search-container" ref={searchRef}>
                <div className="search-input-wrapper">
                  <input 
                    placeholder="Search by name, designation, or county..."
                    className="search-input"
                    aria-labelledby="magic-search"
                    type="text"
                    value={searchQuery}
                    onChange={handleSearchChange}
                    onKeyDown={handleKeyDown}
                  />
                  <button
                    id="magic-search"
                    className="search-btn"
                    title="Search By Name or County"
                    onClick={handleSearchClick}
                  >
                    <FontAwesomeIcon icon={faSearch} className="search-icon" />
                    <span className="search-value">Search</span>
                  </button>
                </div>
                
                {showDropdown && searchResults.length > 0 && (
                  <div className="search-dropdown">
                    {searchResults.slice(0, 5).map((result) => (
                      <div
                        key={result.id || result.userid}
                        className="dropdown-item"
                        onClick={() => handleDropdownSelect(result)}
                        role="button"
                        tabIndex={0}
                      >
                        <div className="dropdown-item-main">
                          <strong>{result.FirstName} {result.LastName}</strong>
                          {result.Designation && <span className="dropdown-designation"> - {result.Designation}</span>}
                        </div>
                        {result.SchoolName && <div className="dropdown-item-sub">{result.SchoolName}</div>}
                        {result.County && <div className="dropdown-item-sub">{result.County}</div>}
                      </div>
                    ))}
                    {searchResults.length > 5 && (
                      <div className="dropdown-more">
                        +{searchResults.length - 5} more results
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Search Results Cards - Show when user has searched */}
          {hasSearched && (
            <div className="search-results-section">
              <div className="results-header">
                <h2>Search Results ({selectedResults.length})</h2>
              </div>
              
              {selectedResults.length > 0 ? (
                <div className="results-grid">
                  {selectedResults.map((user) => (
                <div
                  key={user.id}
                  id={`card-${user.id}`}
                  className={`result-card ${(isFlagFeatureEnabled && flagsByUserid[user.id] && flagsByUserid[user.id].length > 0) ? 'flagged-card' : ''}`}
                  role="article"
                  aria-labelledby={`user-${user.id}-name`}
                  aria-describedby={`user-${user.id}-meta`}
                >
                  <div className="card-content">
                    {/* First Row: User Name */}
                    <div className="card-row user-name-row" style={{ display:'flex', alignItems:'center', justifyContent:'space-between', gap: 8 }}>
                      <div style={{ display:'flex', alignItems:'center', gap: 8 }}>
                        <h2 id={`user-${user.id}-name`} className="user-full-name">
                          {user.FirstName} {user.LastName}
                        </h2>
                        <button
                          className="icon-btn chat-btn"
                          onClick={() => openChatModal(user)}
                          title="Start chat"
                          aria-label="Start chat"
                          style={{
                            background:'transparent',
                            border:'none',
                            cursor: 'pointer',
                            color: '#035a63',
                            fontSize: '16px'
                          }}
                        >
                          💬
                        </button>
                      </div>
                      {isFlagFeatureEnabled && (
                        <button
                          className="icon-btn flag-btn"
                          onClick={() => openFlagModal(user)}
                          title={flagsByUserid[user.id] && flagsByUserid[user.id].length > 0 ? 'Comment added' : 'Add comment'}
                          disabled={flagsByUserid[user.id] && flagsByUserid[user.id].length > 0}
                          aria-label="Flag with comment"
                          aria-disabled={flagsByUserid[user.id] && flagsByUserid[user.id].length > 0}
                          style={{
                            background:'transparent',
                            border:'none',
                            cursor: flagsByUserid[user.id] && flagsByUserid[user.id].length > 0 ? 'not-allowed' : 'pointer',
                            color: flagsByUserid[user.id] && flagsByUserid[user.id].length > 0 ? '#c62828' : '#888'
                          }}
                        >
                          <FontAwesomeIcon icon={faFlag} />
                        </button>
                      )}
                    </div>
                    
                    {/* Second Row: Designation, County, School Name */}
                    <div className="card-row details-row" id={`user-${user.id}-meta`}>
                      <span className="designation-text" aria-label={`Designation: ${user.Designation}`}>
                        {user.Designation}
                      </span>
                    </div>
                    <div className="card-row details-row county-row-spaced" role="group" aria-labelledby={`label-county-${user.id}`}>
                      <span id={`label-county-${user.id}`} className="county-text">
                        {user.County}
                      </span>
                      <span className="county-text">&nbsp;School System</span>
                      <button
                        className="map-icon-inline"
                        onClick={() => {
                          const latitude = user[' latitude'] || user.latitude;
                          const longitude = user.longitude;
                          const schoolLocation = user['school location'] || user.school_location;

                          if (latitude && longitude) {
                            const lat = parseFloat(latitude);
                            const lng = parseFloat(longitude);
                            window.open(`https://www.google.com/maps?q=${lat},${lng}`, '_blank');
                          } else {
                            const locationQuery = schoolLocation || user.SchoolName || `${user.FirstName} ${user.LastName}`;
                            window.open(`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(locationQuery)}`, '_blank');
                          }
                        }}
                        title="Open location in maps"
                        style={{
                          background: 'transparent',
                          border: 'none',
                          cursor: 'pointer',
                          padding: '0',
                          marginLeft: '8px'
                        }}
                      >
                        <img
                          src="https://img.icons8.com/color/48/google-maps-new.png"
                          alt="Google Maps"
                          style={{
                            width: '16px',
                            height: '16px',
                            verticalAlign: 'middle'
                          }}
                        />
                      </button>
                    </div>
                    {/* <div className="card-row contact-row">
                      <span className="contact-icon"><FontAwesomeIcon icon={faLocationDot} /></span>
                      <span className="contact-label">County:</span>
                      {user.County && <span className="contact-value">{user.County}</span>}
                      
                    </div> */}
                    {/* Third Row: Office Number */}
                    <div
                      className="card-row contact-row contact-row-spaced"
                      role="group"
                      aria-labelledby={`label-office-${user.id}`}
                      tabIndex={0}
                    >
                      <span className="contact-icon" aria-hidden="true"><FontAwesomeIcon icon={faPhone} /></span>
                      <span id={`label-office-${user.id}`} className="contact-label">Office:</span>
                      <span className="contact-value" aria-label={`Office number ${user.OfficeNo}`}>{user.OfficeNo}</span>
                    </div>
                    
                    {/* Fourth Row: Mobile Number */}
                    <div
                      className="card-row contact-row contact-row-spaced"
                      role="group"
                      aria-labelledby={`label-mobile-${user.id}`}
                      tabIndex={0}
                    >
                      <span className="contact-icon" aria-hidden="true"><FontAwesomeIcon icon={faMobileScreenButton} /></span>
                      <span id={`label-mobile-${user.id}`} className="contact-label">Mobile:</span>
                      <span className="contact-value" aria-label={`Mobile number ${user.MobileNo}`}>
                        {user.MobileNo}
                        <button
                          className="whatsapp-icon-inline"
                          onClick={() => window.open(`https://wa.me/${user.MobileNo.replace(/\D/g, '')}`, '_blank')}
                          title="Open WhatsApp"
                          style={{
                            background: 'transparent',
                            border: 'none',
                            cursor: 'pointer',
                            color: '#25D366',
                            fontSize: '16px',
                            marginLeft: '4px'
                          }}
                        >
                          <FontAwesomeIcon icon={faWhatsapp} />
                        </button>
                      </span>

                    </div>
                    
                    {/* Fifth Row: Email and Last Updated */}
                    <div
                      className="card-row email-row"
                      role="group"
                      aria-labelledby={`label-email-${user.id}`}
                      tabIndex={0}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          handleEmailClick(
                            user.Email,
                            `Regarding D.I.A.L. Portal`,
                            `Hello ${user.FirstName} ${user.LastName},\n\n`,
                            user.id
                          );
                        }
                      }}
                    >
                      <div className="email-section">
                        <span className="contact-icon" aria-hidden="true"><FontAwesomeIcon icon={faEnvelope} /></span>
                        <span id={`label-email-${user.id}`} className="contact-label">Email:</span>
                        <span className="contact-value email-value" aria-label={`Email ${user.Email}`}>{user.Email}</span>
                      </div>
                      
                    </div>
                   
                    <div className="card-footer">
                      <div className="communication-buttons">
                        <button
                          className="btn primary-btn email-btn"
                          onClick={() => handleEmailClick(
                            user.Email,
                            `Regarding D.I.A.L. Portal`,
                            `Hello ${user.FirstName} ${user.LastName},\n\n`,
                            user.id
                          )}
                          title="Email"
                        >
                          <FontAwesomeIcon icon={faEnvelope} /> Send Email
                        </button>
                        <button
                          className="btn primary-btn sms-btn"
                          onClick={() => handleSMSClick(user.MobileNo)}
                          title="Send SMS"
                        >
                          <FontAwesomeIcon icon={faPaperPlane} /> Send SMS
                        </button>
                        <button
                          className="btn primary-btn call-btn"
                          onClick={() => handleCallOffice(user.OfficeNo)}
                          title="Call Office"
                        >
                          <FontAwesomeIcon icon={faPhone} /> Call Office
                        </button>
                        <button
                          className="btn primary-btn call-btn"
                          onClick={() => handleCallMobile(user.MobileNo)}
                          title="Call Mobile"
                        >
                          <FontAwesomeIcon icon={faMobileScreenButton} /> Call Mobile
                        </button>
                      </div>

                    </div>
                   <span className="last-updated">Last Updated On: September 3, 2025</span>
                  </div>
                  {isFlagFeatureEnabled && flagsByUserid[user.id] && flagsByUserid[user.id].length > 0 && (
                  <div
                    className="flag-comment"
                    
                  >
                    <div className='flag-comment-wpr' >
                      {/* Left part: red icon + "Flagged :" */}
                      <span className='flag-comment-heading'>
                        <FaFlag />
                        Flagged :
                      </span>

                      {/* Right part: black comment text */}
                      <span className='flag-comment-details'>
                        {flagsByUserid[user.id][0].comment}
                      </span>
                    </div>
                  </div>
                )}
                  
                  
                </div>
              ))}
                </div>
              ) : (
                <div className="no-results-message">
                  <div className="no-results-content">
                    <h2>No records match for your search "{searchQuery}"</h2>
                    <p>Try adjusting your search terms.</p>
                  </div>
                </div>
              )}
            </div>
          )}
        </main>
      </div>



      {/* Flag Comment Modal */}
      {isFlagModalOpen && (
        <div className="modal-overlay" role="dialog" aria-modal="true">
          <div className="modal-card">
            <div className="modal-header">
              <h3>Add Comment</h3>
              <button className="modal-close" onClick={closeFlagModal} aria-label="Close">×</button>
            </div>
            <div className="modal-body">
              <div className="form-group mb-0">
                <label htmlFor="flagComment" className='required'>Comment</label>
                <textarea
                  id="flagComment"
                  rows={5}
                  value={flagComment}
                  onChange={(e) => setFlagComment(e.target.value)}
                />
                <div className="help-text">You can add this comment only once. It will be visible on the card.</div>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn secondary-btn" onClick={closeFlagModal}>Cancel</button>
              <button className="btn primary-btn" onClick={handleSubmitFlag} disabled={!flagComment.trim()}>Save</button>
            </div>
          </div>
        </div>
      )}

      {/* Data Upload Modal */}
      {showDataUpload && (
        <DataUpload onClose={handleCloseDataUpload} />
      )}



      {/* Enhanced Chat Modal */}
      {showChatModal && selectedUserForChat && (
        <div className="chat-modal-overlay" role="dialog" aria-modal="true">
          <div className="chat-modal">
            <div className="chat-modal-body">
              {/* Left Panel - Contacts List */}
              <div className="chat-contacts-panel">
                <div className="chat-contacts-title-section">
                  <div className="chat-contacts-title">Contacts</div>
                  <div className="chat-contacts-header">
                    <button className="btn-add-member" onClick={() => setShowAddMemberModal(true)} title="Add member">
                      <FontAwesomeIcon icon={faUser} className="add-member-icon" />
                      <span className="add-member-plus">+</span>
                    </button>
                    <button className="btn-add-contact" onClick={() => openGroupModal('create')} title="Create Group">
                      👥 Group
                    </button>
                  </div>
                </div>
                <div className="chat-contacts-list">
                  <div className="chat-contacts-section">
                    <div className="chat-section-title">Group Chats</div>
                    {groups.length > 0 ? (
                      groups.map((group) => (
                        <div
                          key={group.id}
                          className={`chat-contact-item ${selectedChatContact?.isGroup && selectedChatContact?.id === group.id ? 'active' : ''}`}
                          onClick={() => handleSelectGroup(group.id)}
                        >
                          <div className="chat-contact-avatar group-avatar">👥</div>
                          <div className="chat-contact-info">
                            <div className="chat-contact-name">{group.name}</div>
                            <div className="chat-contact-designation">{group.members?.length || 0} members</div>
                          </div>
                          <span className="chat-contact-badge">Group</span>
                        </div>
                      ))
                    ) : (
                      <div className="chat-section-empty">
                        <p>No groups yet. Tap "Group" to create one.</p>
                      </div>
                    )}
                  </div>

                  <div className="chat-contacts-section">
                    <div className="chat-section-title">Contacts</div>
                    {chatContactsList.length > 0 ? (
                      chatContactsList.map((contact) => {
                        const isActive =
                          !selectedChatContact?.isGroup &&
                          (selectedChatContact?.id === contact.id ||
                            selectedChatContact?.userid === contact.userid);
                        return (
                          <div
                            key={contact.id || contact.userid}
                            className={`chat-contact-item ${isActive ? 'active' : ''}`}
                            onClick={() => setSelectedChatContact(contact)}
                          >
                            <div className="chat-contact-avatar">
                              {contact.FirstName?.[0]}{contact.LastName?.[0]}
                            </div>
                            <div className="chat-contact-info">
                              <div className="chat-contact-name">
                                {contact.FirstName} {contact.LastName}
                              </div>
                              <div className="chat-contact-designation">
                                {contact.Designation}
                              </div>
                            </div>
                          </div>
                        );
                      })
                    ) : (
                      <div className="chat-no-contacts-message">
                        <p>No contacts added yet. Click "+ Add Member" to add users.</p>
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* Right Panel - Chat Area */}
              <div className="chat-messages-panel">
                {selectedChatContact ? (
                  <>
                    <div className="chat-messages-header">
                      <div className="chat-messages-contact-info">
                        <div className="chat-messages-avatar">
                          {selectedChatContact.isGroup ? '👥' : `${selectedChatContact.FirstName?.[0]}${selectedChatContact.LastName?.[0]}`}
                        </div>
                        <div className="chat-messages-user-info">
                          {selectedChatContact.isGroup ? (
                            <>
                              <div className="chat-messages-user-name">{selectedChatContact.name}</div>
                              <button 
                                className="view-members-btn"
                                onClick={() => setShowGroupMembersModal(true)}
                                type="button"
                                title="View group members"
                              >
                                {selectedChatContact.members?.length || 0} members
                              </button>
                              <div className="chat-messages-user-school">Group Chat</div>
                            </>
                          ) : (
                            <>
                              <div className="chat-messages-user-name">{selectedChatContact.FirstName} {selectedChatContact.LastName}</div>
                              <div className="chat-messages-user-designation">{selectedChatContact.Designation}</div>
                              <div className="chat-messages-user-school">{selectedChatContact.SchoolName}</div>
                            </>
                          )}
                        </div>
                      </div>
                      <button className="chat-modal-close" onClick={closeChatModal} aria-label="Close">×</button>
                    </div>

                    <div className="chat-messages-content">
                      {currentChatMessages.length === 0 ? (
                        <div className="chat-no-messages">
                          <div className="chat-no-messages-icon">💬</div>
                          <div className="chat-no-messages-text">
                            {selectedChatContact.isGroup
                              ? `Start a conversation in ${selectedChatContact.name}...`
                              : `Start a conversation with ${selectedChatContact.FirstName}...`}
                          </div>
                        </div>
                      ) : (
                        <div className="chat-messages-list">
                          {currentChatMessages.map((msg) => (
                            <div key={msg.id} className={`chat-message-item ${msg.isOwn ? 'sent' : 'received'}`}>
                              <div className="chat-message-bubble">
                                <div className="chat-message-text">{msg.text}</div>
                                {msg.attachments && msg.attachments.length > 0 && (
                                  <div className="chat-message-attachments">
                                    {msg.attachments.map((att, idx) => (
                                      <button
                                        key={idx}
                                        className="chat-attachment-item"
                                        onClick={() => handleAttachmentOpen(att)}
                                        type="button"
                                        title="Click to download"
                                      >
                                        📎 {att.name}
                                      </button>
                                    ))}
                                  </div>
                                )}
                              </div>
                              <div className="chat-message-time">
                                {new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                              </div>
                            </div>
                          ))}
                          <div ref={chatMessagesEndRef} />
                        </div>
                      )}

                      {/* Group Members List */}
                      {selectedChatContact.isGroup && showGroupMembersList && (
                        <div className="group-members-list-panel">
                          <div className="group-members-list-header">
                            <h4>Group Members</h4>
                            <button
                              className="close-members-list-btn"
                              onClick={() => setShowGroupMembersList(false)}
                              type="button"
                              title="Close members list"
                            >
                              ✕
                            </button>
                          </div>
                          <div className="group-members-list-content">
                            {selectedChatContact.members && selectedChatContact.members.length > 0 ? (
                              selectedChatContact.members.map((member) => (
                                <div key={member.id || member.userid} className="group-member-list-item">
                                  <div className="member-info-list">
                                    <div className="member-avatar-list">
                                      {member.FirstName?.[0]}{member.LastName?.[0]}
                                    </div>
                                    <div className="member-details-list">
                                      <div className="member-name-list">{member.FirstName} {member.LastName}</div>
                                      <div className="member-designation-list">{member.Designation}</div>
                                    </div>
                                  </div>
                                  <button
                                    className="member-remove-btn-list danger"
                                    onClick={() => handleRemoveMemberFromView(member)}
                                    aria-label="Remove member from group"
                                    title="Remove from group"
                                  >
                                    ✕
                                  </button>
                                </div>
                              ))
                            ) : (
                              <div className="no-members-message-list">
                                <p>No members in this group</p>
                              </div>
                            )}
                          </div>
                        </div>
                      )}
                    </div>

                    <div className="chat-input-section">
                      {attachmentFiles.length > 0 && (
                        <div className="chat-attachments-preview">
                          {attachmentFiles.map((file, idx) => (
                            <div key={idx} className="chat-attachment-preview-item">
                              <span className="attachment-icon">📎</span>
                              <span className="attachment-name">{file.name}</span>
                              <button 
                                className="attachment-remove-btn"
                                onClick={() => removeAttachment(idx)}
                                type="button"
                              >
                                ✕
                              </button>
                            </div>
                          ))}
                        </div>
                      )}
                      <div className="chat-input-wrapper">
                        <textarea
                          className="chat-input-field"
                          value={newMessage}
                          onChange={(e) => setNewMessage(e.target.value)}
                          onKeyPress={(e) => {
                            if (e.key === 'Enter' && !e.shiftKey) {
                              e.preventDefault();
                              sendMessageWithAttachments();
                            }
                          }}
                          placeholder="Type a message..."
                          rows="1"
                        />
                        <button 
                          className="chat-attach-btn"
                          onClick={handleAttachmentClick}
                          title="Attach file"
                        >
                          📎
                        </button>
                        <button
                          className="chat-send-btn-whatsapp"
                          onClick={sendMessageWithAttachments}
                          disabled={!newMessage.trim() && attachmentFiles.length === 0}
                          title="Send message"
                        >
                          <FontAwesomeIcon icon={faPaperPlane} />
                        </button>
                      </div>
                      <input
                        ref={fileInputRefChat}
                        type="file"
                        multiple
                        onChange={handleFileSelect}
                        style={{ display: 'none' }}
                      />
                    </div>
                  </>
                ) : (
                  <div className="chat-no-contact-selected">
                    <div className="chat-no-contact-icon">👥</div>
                    <div className="chat-no-contact-text">Select a contact to start chatting</div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* View Group Members Modal */}
      {showGroupMembersModal && selectedChatContact?.isGroup && (
        <div className="modal-overlay" role="dialog" aria-modal="true">
          <div className="modal-card view-members-modal">
            <div className="modal-header">
              <h3>{isAddingMembersInView ? 'Add Members to ' : 'Group Members - '}{selectedChatContact.name}</h3>
              <button className="modal-close" onClick={() => {
                setShowGroupMembersModal(false);
                setIsAddingMembersInView(false);
              }}>×</button>
            </div>
            <div className="modal-body view-members-modal-body">
              {isAddingMembersInView ? (
                <div>
                  <h4 className="section-title">Available Users</h4>
                  {sqliteUsers.filter(u => 
                    u.Designation !== 'State Superintendent' && 
                    !selectedChatContact.members.find(m => (m.id || m.userid) === (u.id || u.userid))
                  ).length === 0 ? (
                    <div className="no-members-available">
                      <p>All available users are already in this group.</p>
                    </div>
                  ) : (
                    <div className="add-members-list">
                      {sqliteUsers.filter(u => 
                        u.Designation !== 'State Superintendent' && 
                        !selectedChatContact.members.find(m => (m.id || m.userid) === (u.id || u.userid))
                      ).map((user) => (
                        <div key={user.id} className="member-item-view">
                          <div className="member-avatar-view">
                            {user.FirstName?.[0]}{user.LastName?.[0]}
                          </div>
                          <div className="member-info-view">
                            <div className="member-name-view">{user.FirstName} {user.LastName}</div>
                            <div className="member-designation-view">{user.Designation}</div>
                            <div className="member-school-view">{user.SchoolName}</div>
                          </div>
                          <button 
                            className="member-add-btn"
                            onClick={() => handleAddMemberInView(user)}
                            aria-label={`Add ${user.FirstName} ${user.LastName}`}
                            title="Add member"
                          >
                            +
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              ) : (
                <>
                  {selectedChatContact.members && selectedChatContact.members.length > 0 ? (
                    <div className="members-list">
                      {selectedChatContact.members.map((member) => (
                        <div key={member.id || member.userid} className="member-item-view">
                          <div className="member-avatar-view">
                            {member.FirstName?.[0]}{member.LastName?.[0]}
                          </div>
                          <div className="member-info-view">
                            <div className="member-name-view">{member.FirstName} {member.LastName}</div>
                            <div className="member-designation-view">{member.Designation}</div>
                            <div className="member-school-view">{member.SchoolName}</div>
                          </div>
                          <button 
                            className="member-remove-btn"
                            onClick={() => handleRemoveMemberClick(member)}
                            aria-label={`Remove ${member.FirstName} ${member.LastName}`}
                            title="Remove member"
                          >
                            ×
                          </button>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="no-members-message">
                      <p>No members in this group</p>
                    </div>
                  )}
                </>
              )}
            </div>
            <div className="modal-footer">
              <button className="btn-cancel" onClick={() => {
                setShowGroupMembersModal(false);
                setIsAddingMembersInView(false);
              }}>Close</button>
              <button className="btn-add-member-small" onClick={() => setIsAddingMembersInView(!isAddingMembersInView)}>
                {isAddingMembersInView ? 'Back' : '+ Add'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Add Member Modal */}
      {showAddMemberModal && (
        <div className="modal-overlay" role="dialog" aria-modal="true">
          <div className="modal-card add-member-modal-large">
            <div className="modal-header">
              <h3>Add Users to Chat</h3>
              <button className="modal-close" onClick={() => setShowAddMemberModal(false)}>×</button>
            </div>
            <div className="modal-body add-member-modal-body">
              <div className="add-member-modal-section">
                <h4 className="section-title">Available Users</h4>
                <div className="add-members-modal-list">
                  {sqliteUsers.filter(u => u.Designation !== 'State Superintendent' && !chatContactsList.find(c => (c.id || c.userid) === (u.id || u.userid))).length === 0 ? (
                    <div className="no-members-available">
                      <p>All available users are already in your chat contacts.</p>
                    </div>
                  ) : (
                    sqliteUsers.filter(u => u.Designation !== 'State Superintendent' && !chatContactsList.find(c => (c.id || c.userid) === (u.id || u.userid))).map((user) => (
                      <div key={user.id} className="add-member-modal-item-large">
                        <div className="member-info">
                          <div className="member-avatar-large">{user.FirstName?.[0]}{user.LastName?.[0]}</div>
                          <div className="member-details-large">
                            <div className="member-name-large">{user.FirstName} {user.LastName}</div>
                            <div className="member-role-large">{user.Designation}</div>
                            <div className="member-school-large">{user.SchoolName}</div>
                          </div>
                        </div>
                        <button 
                          className="member-add-btn-chat"
                          onClick={() => {
                            const userId = user.id || user.userid;
                            const alreadyExists = chatContactsList.some(c => (c.id || c.userid) === userId);
                            if (!alreadyExists) {
                              setChatContactsList(prev => [...prev, user]);
                                setGroupMembers(prev => {
                                  const userId = user.id || user.userid;
                                  const alreadyInGroup = prev.some(member => (member.id || member.userid) === userId);
                                  return alreadyInGroup ? prev : [...prev, user];
                                });
                              setSelectedChatContact(user);
                              setShowAddMemberModal(false);
                              showToast(`${user.FirstName} added to chat!`, 'success');
                            } else {
                              showToast('User already in chat contacts', 'warning');
                            }
                          }}
                          aria-label="Add user to chat"
                        >
                          ✓ Add
                        </button>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn-cancel" onClick={() => setShowAddMemberModal(false)}>Close</button>
            </div>
          </div>
        </div>
      )}

      {/* Manage/Create Group Modal */}
      {showManageGroupModal && (
        <div className="modal-overlay" role="dialog" aria-modal="true">
          <div className="modal-card manage-group-modal">
            <div className="modal-header manage-group-header">
              <div>
                <h3>{groupModalMode === 'edit' ? 'Manage Group Members' : 'Create Group Chat'}</h3>
                <p className="manage-group-subtitle">
                  {groupModalMode === 'edit'
                    ? 'Update members or rename your group.'
                    : 'Pick members to start a new conversation.'}
                </p>
              </div>
              <button className="modal-close" onClick={closeGroupModal}>×</button>
            </div>
            <div className="modal-body manage-group-body">
              <div className="group-name-row">
                <div className="form-group group-name-field">
                  <label className="group-form-label">Group Name</label>
                  <input
                    type="text"
                    className="group-name-input"
                    placeholder="Enter group name..."
                    value={newGroupName}
                    onChange={(e) => setNewGroupName(e.target.value)}
                  />
                </div>
                <div className="group-member-counter">
                  <span>{groupMembers.length}</span>
                  <small>Members</small>
                </div>
              </div>

              <div className="manage-group-columns">
                <div className="manage-group-column">
                  <h4 className="section-title">Current Members ({groupMembers.length})</h4>
                  <div className="group-members-scroll">
                    {groupMembers.length === 0 ? (
                      <div className="no-members-available">
                        <p>No members added yet.</p>
                      </div>
                    ) : (
                      groupMembers.map((member) => (
                        <div key={member.id || member.userid} className="group-member-row current">
                          <div className="member-info">
                            <div className="member-avatar">{member.FirstName?.[0]}{member.LastName?.[0]}</div>
                            <div className="member-details">
                              <div className="member-name">{member.FirstName} {member.LastName}</div>
                              <div className="member-role">{member.Designation}</div>
                            </div>
                          </div>
                          <button
                            className="member-remove-btn danger"
                            onClick={() => handleRemoveMemberClick(member)}
                            aria-label="Remove member"
                          >
                            ✕
                          </button>
                        </div>
                      ))
                    )}
                  </div>
                </div>

                <div className="manage-group-column">
                  <h4 className="section-title">Add Members</h4>
                  <div className="group-members-scroll">
                    {availableGroupMembers.length === 0 ? (
                      <div className="no-members-available">
                        <p>All available users are already in this group.</p>
                      </div>
                    ) : (
                      availableGroupMembers.map((member) => (
                        <div key={member.id || member.userid} className="group-member-row available">
                          <div className="member-info">
                            <div className="member-avatar">{member.FirstName?.[0]}{member.LastName?.[0]}</div>
                            <div className="member-details">
                              <div className="member-name">{member.FirstName} {member.LastName}</div>
                              <div className="member-role">{member.Designation}</div>
                              <div className="member-school">{member.SchoolName}</div>
                            </div>
                          </div>
                          <button
                            className="member-add-btn-chat"
                            onClick={() => handleAddMemberToGroup(member)}
                            aria-label="Add user to group"
                          >
                            +
                          </button>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              </div>
            </div>
            <div className="modal-footer manage-group-footer">
              <button className="btn-cancel" onClick={closeGroupModal}>Cancel</button>
              <button className="btn-create-group" onClick={createGroup}>
                {groupModalMode === 'edit' ? 'Save Changes' : 'Create Group'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Remove Member Confirmation Modal */}
      {showRemoveMemberConfirm && memberToRemove && (
        <div className="modal-overlay" role="dialog" aria-modal="true">
          <div className="modal-card confirm-modal">
            <div className="confirm-header">
              <h4>Remove Member</h4>
            </div>
            <div className="confirm-body">
              <p>Are you sure remove this member from this group?</p>
            </div>
            <div className="confirm-footer">
              <button className="btn-cancel" onClick={cancelRemoveMember}>Cancel</button>
              <button className="btn-remove" onClick={confirmRemoveMember}>OK</button>
            </div>
          </div>
        </div>
      )}

      {/* Attachment Viewer Modal */}
      {showAttachmentViewer && selectedAttachment && (
        <div className="modal-overlay" role="dialog" aria-modal="true">
          <div className="modal-card attachment-viewer-modal attachment-viewer-modal-expanded">
            <div className="modal-header">
              <h3>Attachment Preview</h3>
              <button className="modal-close" onClick={closeAttachmentViewer}>×</button>
            </div>
            <div className="modal-body attachment-viewer-body">
              {isParsingAttachment && (
                <div className="attachment-loading">Loading file...</div>
              )}
              {!isParsingAttachment && attachmentPreviewData && (
                <>
                  {attachmentPreviewData.type === 'table' && attachmentPreviewData.data && (
                    <div className="attachment-table-container">
                      <div className="attachment-sheet-name">{attachmentPreviewData.sheetName}</div>
                      <table className="attachment-table">
                        <thead>
                          <tr>
                            {Object.keys(attachmentPreviewData.data[0] || {}).map((header) => (
                              <th key={header}>{header}</th>
                            ))}
                          </tr>
                        </thead>
                        <tbody>
                          {attachmentPreviewData.data.map((row, idx) => (
                            <tr key={idx}>
                              {Object.values(row).map((cell, cidx) => (
                                <td key={cidx}>{cell}</td>
                              ))}
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                  {attachmentPreviewData.type === 'pdf' && (
                    <div className="attachment-pdf-container">
                      <iframe 
                        src={attachmentPreviewData.url} 
                        className="attachment-pdf-viewer"
                        title="PDF Preview"
                      ></iframe>
                    </div>
                  )}
                  {attachmentPreviewData.type === 'text-file' && (
                    <div className="attachment-text-container">
                      <pre className="attachment-text-content">{attachmentPreviewData.content}</pre>
                    </div>
                  )}
                  {attachmentPreviewData.type === 'text' && (
                    <div className="attachment-message">{attachmentPreviewData.message}</div>
                  )}
                </>
              )}
              {!isParsingAttachment && !attachmentPreviewData && (
                <div className="attachment-preview-content">
                  <div className="attachment-file-icon">📎</div>
                  <div className="attachment-file-name">{selectedAttachment.name}</div>
                  <div className="attachment-file-size">
                    {selectedAttachment.size ? `${(selectedAttachment.size / 1024).toFixed(2)} KB` : 'File'}
                  </div>
                </div>
              )}
            </div>
            <div className="modal-footer attachment-viewer-footer">
              <button className="btn-cancel" onClick={closeAttachmentViewer}>Close</button>
              <button className="btn-download-file" onClick={() => {
                handleDownloadAttachment(selectedAttachment);
                closeAttachmentViewer();
              }}>
                ⬇ Download
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export default Dashboard;