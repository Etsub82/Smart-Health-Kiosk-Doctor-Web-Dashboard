import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';
import toast from 'react-hot-toast';
import { Navigate } from 'react-router-dom';
import { format } from 'date-fns';

const API_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000/api';

const AdminPanel = () => {
  const { isAdmin } = useAuth();
  const [kiosks, setKiosks] = useState([]);
  const [patients, setPatients] = useState([]);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(false);
  const [showKioskModal, setShowKioskModal] = useState(false);
  const [formData, setFormData] = useState({});

  useEffect(() => {
    fetchData();
  }, []);

  if (!isAdmin) {
    return <Navigate to="/dashboard" replace />;
  }

  const fetchData = async () => {
    try {
      setLoading(true);
      const [kiosksRes, patientsRes, statsRes] = await Promise.all([
        axios.get(`${API_URL}/admin/kiosks`),
        axios.get(`${API_URL}/patients?limit=10`),
        axios.get(`${API_URL}/admin/dashboard`),
      ]);
      setKiosks(kiosksRes.data.kiosks || []);
      setPatients(patientsRes.data.patients || []);
      setStats(statsRes.data.stats);
    } catch (error) {
      console.error('Failed to fetch data:', error);
      toast.error('Failed to load data');
    } finally {
      setLoading(false);
    }
  };

  const handleCreateKiosk = async (e) => {
    e.preventDefault();
    try {
      await axios.post(`${API_URL}/admin/kiosks`, formData);
      toast.success('Kiosk registered successfully');
      setShowKioskModal(false);
      setFormData({});
      fetchData();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to register kiosk');
    }
  };

  const handleAcceptPatient = async (patientId) => {
    try {
      // In a real system, this would update patient status
      toast.success('Patient request accepted');
      fetchData();
    } catch (error) {
      toast.error('Failed to accept patient');
    }
  };

  const offlineKiosks = kiosks.filter(k => !k.is_active || (k.last_seen && new Date() - new Date(k.last_seen) > 24 * 60 * 60 * 1000));
  const totalRevenue = 14430; // Placeholder - would come from actual revenue tracking
  const totalClinics = kiosks.length;
  const pendingRequests = patients.filter(p => !p.is_approved).length;

  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-bold text-gray-800">Smart Health Kiosk Admin</h1>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white rounded-lg shadow-md p-6">
          <p className="text-sm text-gray-600 mb-2">Total Revenue</p>
          <p className="text-3xl font-bold text-gray-800 mb-2">{totalRevenue.toLocaleString()} ETB</p>
          <div className="flex items-center">
            <span className="text-green-600 text-sm font-semibold mr-2">+12% this month</span>
            <div className="h-8 w-16 bg-green-100 rounded flex items-end">
              <div className="h-6 w-4 bg-green-500 rounded-t mr-1"></div>
              <div className="h-8 w-4 bg-green-500 rounded-t mr-1"></div>
              <div className="h-5 w-4 bg-green-500 rounded-t"></div>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow-md p-6">
          <p className="text-sm text-gray-600 mb-2">Clinics</p>
          <p className="text-3xl font-bold text-gray-800 mb-2">{totalClinics}</p>
          <div className="flex items-center justify-between">
            <span className="text-green-600 text-sm font-semibold">+4% This Month</span>
            <div className="flex items-center space-x-2">
              <span className="px-2 py-1 bg-yellow-100 text-yellow-700 rounded text-xs font-semibold">
                Pending 12
              </span>
              <span className="px-2 py-1 bg-red-100 text-red-700 rounded text-xs font-semibold">
                High Alert
              </span>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow-md p-6">
          <p className="text-sm text-gray-600 mb-2">Offline Kiosks</p>
          <p className="text-2xl font-bold text-gray-800 mb-2">Total Offline Kiosks {offlineKiosks.length}</p>
          {offlineKiosks.length > 0 && (
            <div className="mt-3 p-3 bg-red-50 rounded border-l-4 border-red-500">
              <p className="font-semibold text-sm text-gray-800">{offlineKiosks[0].name}</p>
              <p className="text-xs text-gray-600">{offlineKiosks[0].location || 'Location N/A'}</p>
              <p className="text-xs text-red-600 mt-1">
                Connection Lost Since {offlineKiosks[0].last_seen ? format(new Date(offlineKiosks[0].last_seen), 'h:mm a') : 'N/A'}
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Add New Clinic Button */}
      <div>
        <button
          onClick={() => {
            setFormData({});
            setShowKioskModal(true);
          }}
          className="px-6 py-3 bg-accent-500 text-white rounded-lg hover:bg-accent-600 transition-colors font-semibold"
        >
          ADD NEW CLINIC
        </button>
      </div>

      {/* List of Clinics */}
      <div className="bg-white rounded-lg shadow-md p-6">
        <h2 className="text-xl font-semibold text-gray-800 mb-4">List Of Clinics</h2>
        {loading ? (
          <div className="flex items-center justify-center h-64">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {kiosks.map((kiosk) => (
              <div key={kiosk.id} className="border rounded-lg p-4 hover:shadow-lg transition-shadow">
                <div className="h-32 bg-gray-200 rounded mb-4 flex items-center justify-center">
                  <span className="text-gray-400 text-sm">Clinic Image</span>
                </div>
                <h3 className="text-lg font-bold text-gray-800 mb-2">{kiosk.name}</h3>
                <div className="space-y-1 text-sm text-gray-600 mb-4">
                  <p>📍 {kiosk.location || 'Address not provided'}</p>
                  <p>📞 Contact: {kiosk.contact || 'N/A'}</p>
                  <p>👥 Patients: {kiosk.patient_count || 0}</p>
                  <p>📊 Readings: {kiosk.total_readings || 0}</p>
                </div>
                <button className="w-full px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors">
                  View Details
                </button>
              </div>
            ))}
            {kiosks.length === 0 && (
              <p className="text-gray-500 col-span-2 text-center py-8">No clinics registered yet</p>
            )}
          </div>
        )}
      </div>

      {/* Recent Patient Request */}
      <div className="bg-white rounded-lg shadow-md p-6">
        <h2 className="text-xl font-semibold text-gray-800 mb-4">Recent Patient Request</h2>
        {patients.length > 0 ? (
          <div className="space-y-4">
            {patients.slice(0, 5).map((patient) => (
              <div key={patient.id} className="border rounded-lg p-4 flex justify-between items-center">
                <div>
                  <p className="font-semibold text-gray-800">
                    {patient.first_name} {patient.last_name}
                  </p>
                  <p className="text-sm text-gray-600">
                    Kiosk: {patient.kiosk_name || 'N/A'}
                  </p>
                  <p className="text-xs text-gray-500 mt-1">
                    Requested: {format(new Date(patient.created_at), 'MMM dd, yyyy')}
                  </p>
                </div>
                <div className="flex gap-2">
                  <button className="px-4 py-2 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300 transition-colors text-sm">
                    Report
                  </button>
                  <button
                    onClick={() => handleAcceptPatient(patient.id)}
                    className="px-4 py-2 bg-accent-500 text-white rounded-lg hover:bg-accent-600 transition-colors text-sm"
                  >
                    Accept
                  </button>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-gray-500 text-center py-8">No patient requests</p>
        )}
      </div>

      {/* Create Kiosk Modal */}
      {showKioskModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 w-full max-w-md">
            <h2 className="text-2xl font-bold text-gray-800 mb-4">Register New Clinic/Kiosk</h2>
            <form onSubmit={handleCreateKiosk} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Kiosk ID</label>
                <input
                  type="text"
                  required
                  value={formData.kioskId || ''}
                  onChange={(e) => setFormData({ ...formData, kioskId: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500"
                  placeholder="e.g., KIOSK-001"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Name</label>
                <input
                  type="text"
                  required
                  value={formData.name || ''}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500"
                  placeholder="e.g., Main Lobby Kiosk"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Location</label>
                <input
                  type="text"
                  value={formData.location || ''}
                  onChange={(e) => setFormData({ ...formData, location: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500"
                  placeholder="e.g., Main Lobby, Floor 1"
                />
              </div>
              <div className="flex gap-4">
                <button
                  type="submit"
                  className="flex-1 px-4 py-2 bg-accent-500 text-white rounded-lg hover:bg-accent-600"
                >
                  Register Clinic
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShowKioskModal(false);
                    setFormData({});
                  }}
                  className="flex-1 px-4 py-2 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300"
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminPanel;
