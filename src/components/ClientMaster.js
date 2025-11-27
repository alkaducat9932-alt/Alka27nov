import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faArrowLeft, faTimes } from '@fortawesome/free-solid-svg-icons';
import { showToast } from '../utils/notify';
import { useAuth } from '../contexts/AuthContext';
import './Dashboard.css';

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

const ClientMaster = () => {
  const navigate = useNavigate();
  const { user } = useAuth();

  const [showCreateClientModal, setShowCreateClientModal] = useState(false);
  const [clientList, setClientList] = useState([]);
  const [isLoadingClients, setIsLoadingClients] = useState(true);
  const [clientFormData, setClientFormData] = useState({
    clientName: '',
    clientEmail: '',
    clientMobile: '',
    website: '',
    contactPersonName: ''
  });
  const [isSubmittingClient, setIsSubmittingClient] = useState(false);
  const [showViewModal, setShowViewModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [selectedClient, setSelectedClient] = useState(null);
  const [editFormData, setEditFormData] = useState({
    clientName: '',
    clientEmail: '',
    clientMobile: '',
    website: '',
    contactPersonName: ''
  });
  const [isSubmittingEdit, setIsSubmittingEdit] = useState(false);

  useEffect(() => {
    fetchClients();
  }, []);

  const fetchClients = async () => {
    setIsLoadingClients(true);
    try {
      const response = await fetchWithAuth('http://localhost:5050/api/client-master');
      
      if (!response.ok) {
        throw new Error('Failed to fetch clients');
      }

      const result = await response.json();
      console.log('Fetched clients:', result);
      if (result.success && Array.isArray(result.clients)) {
        setClientList(result.clients);
      } else {
        setClientList([]);
      }
    } catch (error) {
      console.error('Error fetching clients:', error);
      showToast('Error', 'Failed to load clients', 'error', 3000);
      setClientList([]);
    } finally {
      setIsLoadingClients(false);
    }
  };

  const handleCreateClient = async () => {
    if (isSubmittingClient) return;

    if (!clientFormData.clientName.trim() || !clientFormData.clientEmail.trim() ||
        !clientFormData.clientMobile.trim() || !clientFormData.contactPersonName.trim()) {
      showToast('Please fill in all required fields', '', 'error', 3000);
      return;
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(clientFormData.clientEmail)) {
      showToast('Error', 'Please enter a valid email address', 'error', 3000);
      return;
    }

    setIsSubmittingClient(true);

    try {
      const response = await fetchWithAuth('http://localhost:5050/api/create-client', {
        method: 'POST',
        body: JSON.stringify({
          clientName: clientFormData.clientName.trim(),
          clientEmail: clientFormData.clientEmail.trim(),
          clientMobile: clientFormData.clientMobile.trim(),
          website: clientFormData.website.trim(),
          contactPersonName: clientFormData.contactPersonName.trim(),
          createdBy: user?.Email || 'superadmin@gmail.com'
        })
      });

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result.error || 'Failed to create client');
      }

      showToast('Success', 'Client created successfully!', 'success', 3000);

      setClientFormData({
        clientName: '',
        clientEmail: '',
        clientMobile: '',
        website: '',
        contactPersonName: ''
      });
      setShowCreateClientModal(false);

      fetchClients();

    } catch (error) {
      console.error('Error creating client:', error);
      showToast('Error', error.message || 'Failed to create client', 'error', 5000);
    } finally {
      setIsSubmittingClient(false);
    }
  };

  const handleClientFormChange = (field, value) => {
    setClientFormData(prev => ({
      ...prev,
      [field]: value
    }));
  };

  const handleBackToDashboard = () => {
    navigate('/dashboard');
  };

  const handleViewClient = (client) => {
    setSelectedClient(client);
    setShowViewModal(true);
  };

  const handleEditClient = (client) => {
    setSelectedClient(client);
    setEditFormData({
      clientName: String(client['client.name'] || ''),
      clientEmail: String(client['client.email'] || ''),
      clientMobile: String(client['client.mobile'] || ''),
      website: String(client.website || ''),
      contactPersonName: String(client['contact person name'] || '')
    });
    setShowEditModal(true);
  };

  const handleEditFormChange = (field, value) => {
    setEditFormData(prev => ({
      ...prev,
      [field]: value
    }));
  };

  const handleUpdateClient = async () => {
    if (isSubmittingEdit) return;

    const clientName = String(editFormData.clientName || '').trim();
    const clientEmail = String(editFormData.clientEmail || '').trim();
    const clientMobile = String(editFormData.clientMobile || '').trim();
    const website = String(editFormData.website || '').trim();
    const contactPersonName = String(editFormData.contactPersonName || '').trim();

    if (!clientName || !clientEmail || !clientMobile || !contactPersonName) {
      showToast('Please fill in all required fields', '', 'error', 3000);
      return;
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(clientEmail)) {
      showToast('Error', 'Please enter a valid email address', 'error', 3000);
      return;
    }

    setIsSubmittingEdit(true);

    try {
      const clientId = selectedClient.rowid;
      if (!clientId) {
        throw new Error('Client ID not found');
      }
      
      const response = await fetchWithAuth(`http://localhost:5050/api/update-client/${clientId}`, {
        method: 'PUT',
        body: JSON.stringify({
          clientName: clientName,
          clientEmail: clientEmail,
          clientMobile: clientMobile,
          website: website,
          contactPersonName: contactPersonName
        })
      });

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result.error || 'Failed to update client');
      }

      showToast('Success', 'Client Information updated successfully!', 'success', 3000);
      setShowEditModal(false);
      setSelectedClient(null);
      fetchClients();

    } catch (error) {
      console.error('Error updating client:', error);
      showToast('Error', error.message || 'Failed to update client', 'error', 5000);
    } finally {
      setIsSubmittingEdit(false);
    }
  };

  const closeViewModal = () => {
    setShowViewModal(false);
    setSelectedClient(null);
  };

  const closeEditModal = () => {
    setShowEditModal(false);
    setSelectedClient(null);
    setEditFormData({
      clientName: '',
      clientEmail: '',
      clientMobile: '',
      website: '',
      contactPersonName: ''
    });
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', minHeight: '100vh', background: '#eef1f6', width: '100%' }}>
      {/* Header with Back Button */}
      <div style={{ background: 'white', padding: '16px 24px', borderBottom: '1px solid #e5e7eb', display: 'flex', alignItems: 'center', justifyContent: 'center', position: 'relative', flexShrink: 0 }}>
        <button
          onClick={handleBackToDashboard}
          style={{
            position: 'absolute',
            left: '24px',
            background: 'transparent',
            border: 'none',
            padding: '8px 16px',
            borderRadius: '8px',
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            fontSize: '14px',
            fontWeight: '600',
            color: '#2c3e50',
            transition: 'all 0.2s ease'
          }}
          onMouseOver={(e) => e.target.style.background = '#f8f9fa'}
          onMouseOut={(e) => e.target.style.background = 'transparent'}
        >
          <FontAwesomeIcon icon={faArrowLeft} style={{ fontSize: '14px' }} />
          Back to Dashboard
        </button>
        <h1 style={{ margin: 0, fontSize: '24px', fontWeight: '700', color: '#2c3e50' }}>Client Master</h1>
        <button
          type="button"
          className="btn-create-client-table"
          onClick={() => setShowCreateClientModal(true)}
          style={{ position: 'absolute', right: '24px' }}
        >
          Create Client
        </button>
      </div>

      {/* Main Content */}
      <div style={{ flex: 1, overflow: 'hidden', display: 'flex', padding: '24px', width: '100%' }}>
        {/* Client Master Content */}
        <div style={{ background: 'white', borderRadius: '12px', boxShadow: '0 10px 40px rgba(0, 0, 0, 0.15)', width: '100%', height: '100%', display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
          <div className="client-master-content" style={{ height: '100%' }}>
            {!showCreateClientModal ? (
              <>
                <div className="client-table-wrapper">
                  {isLoadingClients ? (
                    <div className="loading-message">Loading clients...</div>
                  ) : clientList.length > 0 ? (
                    <table className="client-table">
                      <thead>
                        <tr>
                          <th>Client Name</th>
                          <th>Client Email</th>
                          <th>Client Mobile</th>
                          <th>Website</th>
                          <th>Contact Person Name</th>
                          <th>Actions</th>
                        </tr>
                      </thead>
                      <tbody>
                        {clientList.map((client, index) => (
                          <tr key={index}>
                            <td>{client['client.name'] || '-'}</td>
                            <td>{client['client.email'] || '-'}</td>
                            <td>{client['client.mobile'] || '-'}</td>
                            <td>{client.website || '-'}</td>
                            <td>{client['contact person name'] || '-'}</td>
                            <td>
                              <div style={{ display: 'flex', gap: '8px', justifyContent: 'flex-end' }}>
                                <button
                                  onClick={() => handleViewClient(client)}
                                  className="btn-client-view"
                                  title="View client details"
                                >
                                  View
                                </button>
                                <button
                                  onClick={() => handleEditClient(client)}
                                  className="btn-client-edit"
                                  title="Edit client details"
                                >
                                  Edit
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  ) : (
                    <div className="empty-message">No clients found</div>
                  )}
                </div>
              </>
            ) : (
              <form className="client-form">
                <div className="form-group">
                  <label htmlFor="clientName" className="required">Client Name</label>
                  <input
                    id="clientName"
                    type="text"
                    value={clientFormData.clientName}
                    onChange={(e) => handleClientFormChange('clientName', e.target.value)}
                    placeholder="Enter client name"
                    required
                  />
                </div>

                <div className="form-group">
                  <label htmlFor="clientEmail" className="required">Client Email</label>
                  <input
                    id="clientEmail"
                    type="email"
                    value={clientFormData.clientEmail}
                    onChange={(e) => handleClientFormChange('clientEmail', e.target.value)}
                    placeholder="Enter client email"
                    required
                  />
                </div>

                <div className="form-group">
                  <label htmlFor="clientMobile" className="required">Client Mobile</label>
                  <input
                    id="clientMobile"
                    type="tel"
                    value={clientFormData.clientMobile}
                    onChange={(e) => handleClientFormChange('clientMobile', e.target.value)}
                    placeholder="Enter client mobile number"
                    maxLength="10"
                    required
                  />
                </div>

                <div className="form-group">
                  <label htmlFor="website">Website</label>
                  <input
                    id="website"
                    type="url"
                    value={clientFormData.website}
                    onChange={(e) => handleClientFormChange('website', e.target.value)}
                    placeholder="Enter website URL (optional)"
                  />
                </div>

                <div className="form-group">
                  <label htmlFor="contactPersonName" className="required">Contact Person Name</label>
                  <input
                    id="contactPersonName"
                    type="text"
                    value={clientFormData.contactPersonName}
                    onChange={(e) => handleClientFormChange('contactPersonName', e.target.value)}
                    placeholder="Enter contact person name"
                    required
                  />
                </div>

                <div className="client-master-actions">
                  <button
                    type="button"
                    className="btn-cancel-client"
                    onClick={() => setShowCreateClientModal(false)}
                    disabled={isSubmittingClient}
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    className="btn-submit-client"
                    onClick={handleCreateClient}
                    disabled={isSubmittingClient}
                  >
                    {isSubmittingClient ? 'Creating...' : 'Submit'}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      </div>

      {showViewModal && selectedClient && (
        <div className="modal-overlay" onClick={closeViewModal}>
          <div className="modal-card" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2>Client Details</h2>
              <button
                className="modal-close-btn"
                onClick={closeViewModal}
                type="button"
              >
                <FontAwesomeIcon icon={faTimes} />
              </button>
            </div>
            <div className="modal-body">
              <div className="view-details-grid">
                <div className="detail-row">
                  <label className="detail-label">Client Name</label>
                  <p className="detail-value">{selectedClient['client.name'] || '-'}</p>
                </div>

                <div className="detail-row">
                  <label className="detail-label">Client Email</label>
                  <p className="detail-value">{selectedClient['client.email'] || '-'}</p>
                </div>

                <div className="detail-row">
                  <label className="detail-label">Client Mobile</label>
                  <p className="detail-value">{selectedClient['client.mobile'] || '-'}</p>
                </div>

                <div className="detail-row-two-cols">
                  <div className="detail-col">
                    <label className="detail-label">Website</label>
                    <p className="detail-value">{selectedClient.website || '-'}</p>
                  </div>
                  <div className="detail-col">
                    <label className="detail-label">Contact Person Name</label>
                    <p className="detail-value">{selectedClient['contact person name'] || '-'}</p>
                  </div>
                </div>
              </div>
            </div>
            <div className="modal-footer">
              <button
                type="button"
                className="btn-close-view"
                onClick={closeViewModal}
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {showEditModal && selectedClient && (
        <div className="modal-overlay" onClick={closeEditModal}>
          <div className="modal-card" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2>Edit Client</h2>
              <button
                className="modal-close-btn"
                onClick={closeEditModal}
                type="button"
              >
                <FontAwesomeIcon icon={faTimes} />
              </button>
            </div>
            <div className="modal-body">
              <form className="client-form">
                <div className="form-group">
                  <label htmlFor="editClientName" className="required">Client Name</label>
                  <input
                    id="editClientName"
                    type="text"
                    value={editFormData.clientName}
                    onChange={(e) => handleEditFormChange('clientName', e.target.value)}
                    placeholder="Enter client name"
                    required
                  />
                </div>

                <div className="form-group">
                  <label htmlFor="editClientEmail" className="required">Client Email</label>
                  <input
                    id="editClientEmail"
                    type="email"
                    value={editFormData.clientEmail}
                    onChange={(e) => handleEditFormChange('clientEmail', e.target.value)}
                    placeholder="Enter client email"
                    required
                  />
                </div>

                <div className="form-group">
                  <label htmlFor="editClientMobile" className="required">Client Mobile</label>
                  <input
                    id="editClientMobile"
                    type="tel"
                    value={editFormData.clientMobile}
                    onChange={(e) => handleEditFormChange('clientMobile', e.target.value)}
                    placeholder="Enter client mobile number"
                    maxLength="10"
                    required
                  />
                </div>

                <div className="form-group">
                  <label htmlFor="editWebsite">Website</label>
                  <input
                    id="editWebsite"
                    type="url"
                    value={editFormData.website}
                    onChange={(e) => handleEditFormChange('website', e.target.value)}
                    placeholder="Enter website URL (optional)"
                  />
                </div>

                <div className="form-group">
                  <label htmlFor="editContactPersonName" className="required">Contact Person Name</label>
                  <input
                    id="editContactPersonName"
                    type="text"
                    value={editFormData.contactPersonName}
                    onChange={(e) => handleEditFormChange('contactPersonName', e.target.value)}
                    placeholder="Enter contact person name"
                    required
                  />
                </div>
              </form>
            </div>
            <div className="modal-footer">
              <button
                type="button"
                className="btn-cancel-client"
                onClick={closeEditModal}
                disabled={isSubmittingEdit}
              >
                Cancel
              </button>
              <button
                type="button"
                className="btn-submit-client"
                onClick={handleUpdateClient}
                disabled={isSubmittingEdit}
              >
                {isSubmittingEdit ? 'Updating...' : 'Update'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ClientMaster;
