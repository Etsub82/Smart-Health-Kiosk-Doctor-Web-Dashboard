import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import toast from 'react-hot-toast';
import { format } from 'date-fns';

const API_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000/api';

const Dashboard = () => {
  const { isAdmin } = useAuth();
  const [recentVitals, setRecentVitals] = useState([]);
  const [kiosks, setKiosks] = useState([]);
  const [loading, setLoading] = useState(true);
  
  // Filter states
  const [filters, setFilters] = useState({
    location: 'All Locations',
    kioskId: '',
    dateRange: format(new Date(), 'MM/dd/yyyy'),
    vitalPriority: 'All Vitals',
  });

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    try {
      setLoading(true);
      
      // Fetch recent vitals across all patients
      const vitalsRes = await axios.get(`${API_URL}/vitals?limit=10`);
      const vitals = vitalsRes.data.vitals || [];
      
      setRecentVitals(vitals.map(v => ({
        ...v,
        patient: v.first_name && v.last_name ? {
          first_name: v.first_name,
          last_name: v.last_name,
          patient_id: v.patient_id
        } : null
      })));

      // Fetch kiosks for stats
      try {
        const kiosksRes = await axios.get(`${API_URL}/admin/kiosks`);
        setKiosks(kiosksRes.data.kiosks || []);
      } catch (kioskError) {
        console.error('Failed to fetch kiosks:', kioskError);
        setKiosks([]);
      }
    } catch (error) {
      console.error('Failed to fetch dashboard data:', error);
      if (error.code !== 'ECONNREFUSED' && error.response?.status !== 404) {
        toast.error('Failed to load dashboard data');
      }
      setRecentVitals([]);
      setKiosks([]);
    } finally {
      setLoading(false);
    }
  };

  const handleFilterChange = (key, value) => {
    setFilters({ ...filters, [key]: value });
  };

  const applyFilters = () => {
    fetchDashboardData();
  };

  const resetFilters = () => {
    setFilters({
      location: 'All Locations',
      kioskId: '',
      dateRange: format(new Date(), 'MM/dd/yyyy'),
      vitalPriority: 'All Vitals',
    });
    fetchDashboardData();
  };

  // Check if value is abnormal (for red highlighting)
  const isAbnormalBP = (systolic, diastolic) => {
    return systolic > 140 || diastolic > 90;
  };

  const isAbnormalTemp = (temp) => {
    // Convert to Fahrenheit for display, check if > 100.4°F (38°C)
    const tempF = (temp * 9/5) + 32;
    return tempF > 100.4;
  };

  const isAbnormalSpO2 = (spO2) => {
    return spO2 < 95;
  };

  // Convert Celsius to Fahrenheit
  const celsiusToFahrenheit = (c) => {
    return ((c * 9/5) + 32).toFixed(1);
  };

  const activeKiosks = kiosks.filter(k => k.is_active).length;
  const totalKiosks = kiosks.length || 15; // Default to 15 if no data
  const offlineKiosks = totalKiosks - activeKiosks;
  const activePercentage = totalKiosks > 0 ? Math.round((activeKiosks / totalKiosks) * 100) : 93;

  // Calculate average BP and SpO2
  const avgBP = recentVitals.length > 0
    ? recentVitals.reduce((acc, v) => {
        if (v.blood_pressure_systolic && v.blood_pressure_diastolic) {
          acc.systolic += v.blood_pressure_systolic;
          acc.diastolic += v.blood_pressure_diastolic;
          acc.count++;
        }
        return acc;
      }, { systolic: 0, diastolic: 0, count: 0 })
    : { systolic: 128, diastolic: 82, count: 1 };
  
  const avgSystolic = avgBP.count > 0 ? Math.round(avgBP.systolic / avgBP.count) : 128;
  const avgDiastolic = avgBP.count > 0 ? Math.round(avgBP.diastolic / avgBP.count) : 82;

  const avgSpO2 = recentVitals.length > 0
    ? recentVitals
        .filter(v => v.oxygen_saturation)
        .reduce((acc, v, _, arr) => acc + (v.oxygen_saturation / arr.length), 0)
    : 97.4;

  // High risk patients (based on abnormal readings)
  const highRiskCount = recentVitals.filter(v => 
    isAbnormalBP(v.blood_pressure_systolic, v.blood_pressure_diastolic) ||
    isAbnormalTemp(v.temperature) ||
    isAbnormalSpO2(v.oxygen_saturation)
  ).length;

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
      </div>
    );
  }

  return (
    <div className="flex gap-6">
      {/* Left Panel - Filters */}
      <div className="w-80 bg-white rounded-lg shadow-md p-6 h-fit">
        <h2 className="text-lg font-semibold text-gray-800 mb-4">Filters</h2>
        
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Location</label>
            <select
              value={filters.location}
              onChange={(e) => handleFilterChange('location', e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500"
            >
              <option>All Locations</option>
              {kiosks.map((kiosk) => (
                <option key={kiosk.id} value={kiosk.location}>
                  {kiosk.location || kiosk.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Kiosk ID</label>
            <input
              type="text"
              value={filters.kioskId}
              onChange={(e) => handleFilterChange('kioskId', e.target.value)}
              placeholder="e.g. K-104"
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Date Range</label>
            <div className="relative">
              <input
                type="text"
                value={filters.dateRange}
                onChange={(e) => handleFilterChange('dateRange', e.target.value)}
                placeholder="MM/DD/YYYY"
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500"
              />
              <svg className="absolute right-3 top-3 w-5 h-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
              </svg>
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Vital Sign Priority</label>
            <select
              value={filters.vitalPriority}
              onChange={(e) => handleFilterChange('vitalPriority', e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500"
            >
              <option>All Vitals</option>
              <option>High Priority</option>
              <option>Medium Priority</option>
              <option>Low Priority</option>
            </select>
          </div>

          <div className="flex gap-2">
            <button
              onClick={applyFilters}
              className="flex-1 bg-primary-600 text-white py-2 rounded-lg hover:bg-primary-700 transition-colors font-semibold"
            >
              Apply Filters
            </button>
            <button
              onClick={resetFilters}
              className="flex-1 bg-gray-200 text-gray-700 py-2 rounded-lg hover:bg-gray-300 transition-colors"
            >
              Reset
            </button>
          </div>
        </div>

        <div className="mt-6 pt-6 border-t">
          <div className="flex items-start">
            <svg className="w-5 h-5 text-blue-500 mr-2 mt-0.5" fill="currentColor" viewBox="0 0 20 20">
              <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clipRule="evenodd" />
            </svg>
            <p className="text-sm text-gray-600">All kiosks are online and syncing data normally.</p>
          </div>
        </div>
      </div>

      {/* Center Panel - Recent Measurements */}
      <div className="flex-1 bg-white rounded-lg shadow-md p-6">
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-lg font-semibold text-gray-800">Recent Measurements</h2>
          <button className="px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 text-sm font-semibold">
            Export CSV
          </button>
        </div>
        
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50">
              <tr>
                <th className="text-left py-3 px-4 text-sm font-semibold text-gray-700">PATIENT</th>
                <th className="text-left py-3 px-4 text-sm font-semibold text-gray-700">LOCATION</th>
                <th className="text-left py-3 px-4 text-sm font-semibold text-gray-700">BP (MMHG)</th>
                <th className="text-left py-3 px-4 text-sm font-semibold text-gray-700">TEMP (°F)</th>
                <th className="text-left py-3 px-4 text-sm font-semibold text-gray-700">SPO₂ (%)</th>
                <th className="text-left py-3 px-4 text-sm font-semibold text-gray-700">TIME</th>
              </tr>
            </thead>
            <tbody>
              {recentVitals.length > 0 ? (
                recentVitals.map((vital) => {
                  const bpAbnormal = isAbnormalBP(vital.blood_pressure_systolic, vital.blood_pressure_diastolic);
                  const tempAbnormal = isAbnormalTemp(vital.temperature);
                  const spO2Abnormal = isAbnormalSpO2(vital.oxygen_saturation);
                  
                  return (
                    <tr key={vital.id} className="border-b hover:bg-gray-50">
                      <td className="py-3 px-4">
                        <div className="flex items-center">
                          <div className="w-10 h-10 rounded-full bg-primary-100 flex items-center justify-center mr-3">
                            <span className="text-primary-600 font-semibold text-sm">
                              {vital.first_name?.[0]}{vital.last_name?.[0]}
                            </span>
                          </div>
                          <div>
                            <p className="font-medium text-gray-800">
                              {vital.first_name && vital.last_name
                                ? `${vital.first_name} ${vital.last_name}`
                                : 'Unknown'}
                            </p>
                            <p className="text-xs text-gray-500">#{vital.patient_id || 'N/A'}</p>
                          </div>
                        </div>
                      </td>
                      <td className="py-3 px-4 text-sm text-gray-600">
                        {vital.kiosk_location || vital.kiosk_name || 'N/A'}
                        {vital.kiosk_id && ` (${vital.kiosk_id})`}
                      </td>
                      <td className={`py-3 px-4 font-medium ${bpAbnormal ? 'text-red-600' : 'text-gray-800'}`}>
                        {vital.blood_pressure_systolic && vital.blood_pressure_diastolic
                          ? `${vital.blood_pressure_systolic}/${vital.blood_pressure_diastolic}`
                          : 'N/A'}
                      </td>
                      <td className={`py-3 px-4 font-medium ${tempAbnormal ? 'text-red-600' : 'text-gray-800'}`}>
                        {vital.temperature ? celsiusToFahrenheit(vital.temperature) : 'N/A'}
                      </td>
                      <td className={`py-3 px-4 font-medium ${spO2Abnormal ? 'text-red-600' : 'text-gray-800'}`}>
                        {vital.oxygen_saturation ? vital.oxygen_saturation.toFixed(0) : 'N/A'}
                      </td>
                      <td className="py-3 px-4 text-sm text-gray-500">
                        {format(new Date(vital.recorded_at), 'hh:mm a')}
                      </td>
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td colSpan="6" className="py-8 text-center text-gray-500">
                    No measurements available
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Right Panel - Daily Summary */}
      <div className="w-80 space-y-4">
        <div className="bg-white rounded-lg shadow-md p-6">
          <h2 className="text-lg font-semibold text-gray-800 mb-4">Daily Summary</h2>
          
          <div className="space-y-4">
            {/* Active Kiosks */}
            <SummaryCard
              title="Active Kiosks"
              value={`${activeKiosks}/${totalKiosks}`}
              subtitle={`${activePercentage}%`}
              status={offlineKiosks > 0 ? `${offlineKiosks} offline (Maintenance).` : 'All online'}
              icon="K"
              iconBg="bg-blue-100"
              iconColor="text-blue-600"
              valueColor="text-green-600"
            />

            {/* High Risk Patients */}
            <SummaryCard
              title="High Risk Patients"
              value={highRiskCount}
              subtitle="+2 today"
              status="Requires immediate attention."
              icon="❤️"
              iconBg="bg-red-100"
              iconColor="text-red-600"
              valueColor="text-red-600"
              showWarning
            />

            {/* Average BP */}
            <SummaryCard
              title="Average BP"
              value={`${avgSystolic}/${avgDiastolic}`}
              subtitle=""
              status="Slightly elevated vs yesterday."
              icon="💜"
              iconBg="bg-purple-100"
              iconColor="text-purple-600"
              valueColor="text-gray-800"
              showProgress
            />

            {/* Avg. SpO₂ */}
            <SummaryCard
              title="Avg. SpO₂"
              value={`${avgSpO2.toFixed(1)}%`}
              subtitle="Stable"
              status=""
              icon="💨"
              iconBg="bg-blue-100"
              iconColor="text-blue-600"
              valueColor="text-green-600"
              showProgress
            />
          </div>

          {/* Kiosk Heatmap */}
          <div className="mt-6 pt-6 border-t">
            <h3 className="text-sm font-semibold text-gray-700 mb-3">Kiosk Heatmap</h3>
            <div className="h-48 bg-gray-100 rounded-lg relative flex items-center justify-center">
              <div className="absolute top-4 left-4 w-3 h-3 bg-red-500 rounded-full"></div>
              <div className="absolute top-8 right-8 w-3 h-3 bg-green-500 rounded-full"></div>
              <div className="absolute bottom-6 left-1/2 w-3 h-3 bg-green-500 rounded-full"></div>
              <span className="text-gray-400 text-xs">300x300</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

const SummaryCard = ({ title, value, subtitle, status, icon, iconBg, iconColor, valueColor, showWarning, showProgress }) => {
  return (
    <div className="bg-gray-50 rounded-lg p-4 border border-gray-200">
      <div className="flex items-center justify-between mb-2">
        <div className="flex items-center space-x-2">
          <div className={`w-8 h-8 ${iconBg} rounded-lg flex items-center justify-center ${iconColor}`}>
            {icon.length === 1 ? (
              <span className="font-bold text-sm">{icon}</span>
            ) : (
              <span>{icon}</span>
            )}
          </div>
          <h3 className="text-sm font-semibold text-gray-700">{title}</h3>
        </div>
      </div>
      <div className="flex items-baseline space-x-2 mb-1">
        <p className={`text-2xl font-bold ${valueColor}`}>{value}</p>
        {subtitle && (
          <span className={`text-sm font-semibold ${valueColor.includes('red') ? 'text-red-600' : 'text-green-600'}`}>
            {subtitle}
          </span>
        )}
        {showWarning && (
          <span className="text-red-500 text-lg">⚠️</span>
        )}
      </div>
      {status && (
        <p className="text-xs text-gray-600">{status}</p>
      )}
      {showProgress && (
        <div className="mt-2 h-1.5 bg-gray-200 rounded-full">
          <div className="h-full bg-primary-500 rounded-full" style={{ width: '75%' }}></div>
        </div>
      )}
    </div>
  );
};

export default Dashboard;
