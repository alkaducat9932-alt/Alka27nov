import React, { useState, useRef, useEffect } from 'react';
import { FaUpload } from 'react-icons/fa';
import './DataUpload.css';

const DataUpload = ({ onClose }) => {
  const [selectedFile, setSelectedFile] = useState(null);
  const [uploadedFiles, setUploadedFiles] = useState([]); // Files in temp folder
  const [savedFiles, setSavedFiles] = useState([]); // Files in saved folder
  const [isUploading, setIsUploading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const fileInputRef = useRef(null);

  // Fetch saved files on component mount
  useEffect(() => {
    fetchSavedFiles();
  }, []);

  const fetchSavedFiles = async () => {
    try {
      const response = await fetch('http://localhost:5050/api/saved-files', {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('connectedin_token')}`
        }
      });

      if (response.ok) {
        const result = await response.json();
        // Add slNo to each file
        const filesWithSlNo = result.files.map((file, index) => ({
          ...file,
          slNo: index + 1
        }));
        setSavedFiles(filesWithSlNo);
      } else {
        console.error('Failed to fetch saved files');
        setSavedFiles([]);
      }
    } catch (error) {
      console.error('Error fetching saved files:', error);
      setSavedFiles([]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleFileChange = (event) => {
    const file = event.target.files[0];
    if (file) {
      // Check file extension
      const extension = file.name.toLowerCase().split('.').pop();
      const allowedExtensions = ['json', 'xlsx', 'xls', 'csv'];
      
      if (!allowedExtensions.includes(extension)) {
        alert('Only JSON, XLSX, XLS, and CSV files are allowed');
        event.target.value = ''; // Clear the file input
        return;
      }

      setSelectedFile(file);
    }
  };

  const handleUpload = async () => {
    if (!selectedFile) {
      alert('Please select a file first.');
      return;
    }

    if (selectedFile.name === 'users.json') {
      alert('File name not allowed.');
      return;
    }

    setIsUploading(true);

    try {
      const formData = new FormData();
      formData.append('file', selectedFile);

      const response = await fetch('http://localhost:5050/api/upload', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('connectedin_token')}`
        },
        body: formData
      });

      if (response.ok) {
        const result = await response.json();
        // Add to uploaded files (temp folder)
        const newUploadedFile = {
          file: selectedFile.name,
          records: result.records || 'N/A',
          status: 'uploaded'
        };
        setUploadedFiles([...uploadedFiles, newUploadedFile]);
        setSelectedFile(null);
        if (fileInputRef.current) {
          fileInputRef.current.value = '';
        }
        alert('File uploaded successfully!');
      } else {
        const error = await response.json();
        alert(`Upload failed: ${error.error}`);
      }
    } catch (error) {
      console.error('Upload error:', error);
      alert('Upload failed. Please try again.');
    } finally {
      setIsUploading(false);
    }
  };

  const handleCancel = async () => {
    // Clean up temp files if any uploaded files exist
    if (uploadedFiles.length > 0) {
      try {
        // Note: Since we can't directly delete server files from client,
        // we'll just clear the state and let the server handle cleanup
        // In a production app, you might want to add a cleanup endpoint
        console.log('Cleaning up uploaded files from temp folder...');
      } catch (error) {
        console.error('Error during cleanup:', error);
      }
    }

    // Clear all state
    setSelectedFile(null);
    setUploadedFiles([]);
    setSavedFiles([]);

    // Clear file input
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }

    // Close the modal/form
    onClose();
  };

  const handleSave = async () => {
    if (uploadedFiles.length === 0) {
      alert('No files to save. Please upload a file first.');
      return;
    }

    setIsSaving(true);

    try {
      // Save all uploaded files
      for (const file of uploadedFiles) {
        const response = await fetch('http://localhost:5050/api/save-file', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${localStorage.getItem('connectedin_token')}`
          },
          body: JSON.stringify({ fileName: file.file })
        });

        if (!response.ok) {
          const error = await response.json();
          alert(`Failed to save ${file.file}: ${error.error}`);
          return;
        }
      }

      // Refresh saved files list
      await fetchSavedFiles();
      setUploadedFiles([]); // Clear uploaded files after saving

      alert('All files saved successfully!');
      onClose();
    } catch (error) {
      console.error('Save error:', error);
      alert('Save failed. Please try again.');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="data-upload-overlay">
      <div className="data-upload-card">
        <div className="data-upload-header">
          <FaUpload className="upload-icon" />
          <h2>Data Upload</h2>
        </div>

        <div className="upload-section">
          <label htmlFor="file-input" className="file-label">
            Choose File *
          </label>
          <div className="file-input-container">
            <input
              id="file-input"
              type="file"
              accept=".json,.xls,.csv"
              onChange={handleFileChange}
              ref={fileInputRef}
              className="file-input"
            />
            <button
              type="button"
              className="upload-btn"
              onClick={handleUpload}
              disabled={!selectedFile || isUploading}
            >
              {isUploading ? 'Uploading...' : 'Upload'}
            </button>
          </div>
        </div>

        <div className="upload-log-section">
          <h3>Upload Log</h3>
          {isLoading ? (
            <p>Loading saved files...</p>
          ) : (
            <table className="upload-table">
              <thead>
                <tr>
                  <th>Sl No.</th>
                  <th>File</th>
                  <th>Created</th>
                  <th>Updated</th>
                  <th>Records</th>
                </tr>
              </thead>
              <tbody>
                {savedFiles.map((file) => (
                  <tr key={file.slNo}>
                    <td>{file.slNo}</td>
                    <td>{file.file}</td>
                    <td>{file.created}</td>
                    <td>{file.updated}</td>
                    <td>{file.records}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>

        <div className="action-buttons">
          <button
            type="button"
            className="cancel-btn"
            onClick={handleCancel}
          >
            Cancel
          </button>
          <button
            type="button"
            className="save-btn"
            onClick={handleSave}
            disabled={isSaving || uploadedFiles.length === 0}
          >
            {isSaving ? 'Saving...' : 'Save'}
          </button>
        </div>
      </div>
    </div>
  );
};

export default DataUpload;
