import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import toast from 'react-hot-toast';
import { useAuth } from '../context/AuthContext';

const API_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000/api';

const FindClinic = () => {
  const { isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const [clinics, setClinics] = useState([]);
  const [filteredClinics, setFilteredClinics] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterNearby, setFilterNearby] = useState('');
  const [filterRated, setFilterRated] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchClinics();
  }, []);

  useEffect(() => {
    filterClinics();
  }, [searchTerm, filterNearby, filterRated, clinics]);

  const fetchClinics = async () => {
    try {
      setLoading(true);
      // Fetch kiosks as clinics
      const response = await axios.get(`${API_URL}/admin/kiosks`);
      const kiosks = response.data.kiosks || [];
      
      // Transform kiosks to clinic format
      const clinicsData = kiosks.map((kiosk, index) => ({
        id: kiosk.id,
        name: kiosk.name,
        location: kiosk.location || 'Central District',
        distance: `${(Math.random() * 5 + 0.5).toFixed(1)}km Away`,
        rating: '4.5k',
        description: `Healthcare facility providing comprehensive medical services.`,
        image: null, // Placeholder for clinic image
        patientCount: kiosk.patient_count || 0,
        totalReadings: kiosk.total_readings || 0,
      }));
      
      setClinics(clinicsData);
      setFilteredClinics(clinicsData);
    } catch (error) {
      console.error('Failed to fetch clinics:', error);
      // Use sample data if API fails
      setClinics(getSampleClinics());
      setFilteredClinics(getSampleClinics());
    } finally {
      setLoading(false);
    }
  };

  const getSampleClinics = () => [
    {
      id: 1,
      name: 'Tikur Anbessa Specialised Hospital',
      location: 'Central District',
      distance: '2.4km Away',
      rating: '4.5k',
      description: 'A specialized hospital in Addis Ababa, Ethiopia, established in 1964. Serves as a main teaching hospital for clinical training.',
      image: null,
    },
    {
      id: 2,
      name: 'Menelik II Referral Hospital',
      location: 'Central District',
      distance: '1.2km Away',
      rating: '4.5k',
      description: 'A prominent public healthcare facility in Addis Ababa, established in 1909, providing comprehensive medical services.',
      image: null,
    },
  ];

  const filterClinics = () => {
    let filtered = [...clinics];

    // Search filter
    if (searchTerm) {
      filtered = filtered.filter(clinic =>
        clinic.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        clinic.location.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }

    // Nearby filter
    if (filterNearby) {
      filtered = filtered.sort((a, b) => {
        const distA = parseFloat(a.distance);
        const distB = parseFloat(b.distance);
        return distA - distB;
      });
    }

    // Top rated filter
    if (filterRated) {
      filtered = filtered.sort((a, b) => {
        const ratingA = parseFloat(a.rating);
        const ratingB = parseFloat(b.rating);
        return ratingB - ratingA;
      });
    }

    setFilteredClinics(filtered);
  };

  const handleSendRequest = (clinic) => {
    if (!isAuthenticated) {
      toast.error('Please login to send a request');
      navigate('/login');
      return;
    }
    navigate(`/subscription/${clinic.id}`, { state: { clinic } });
  };

  return (
    <div className="min-h-screen bg-gray-50 p-6">
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <div className="flex items-center mb-6">
          <button
            onClick={() => navigate(-1)}
            className="mr-4 p-2 hover:bg-gray-200 rounded-lg"
          >
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
            </svg>
          </button>
          <h1 className="text-3xl font-bold text-gray-800">FIND CLINIC</h1>
        </div>

        {/* Search Bar */}
        <div className="bg-white rounded-lg shadow-md p-4 mb-6">
          <div className="flex gap-4">
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search For Clinic........."
              className="flex-1 px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
            />
            <button className="px-6 py-3 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors font-semibold">
              Search
            </button>
          </div>
        </div>

        {/* Filter Options */}
        <div className="flex gap-4 mb-6">
          <select
            value={filterNearby}
            onChange={(e) => setFilterNearby(e.target.value)}
            className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500"
          >
            <option value="">Near By</option>
            <option value="asc">Sort by Distance</option>
          </select>
          <select
            value={filterRated}
            onChange={(e) => setFilterRated(e.target.value)}
            className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500"
          >
            <option value="">Top Rated</option>
            <option value="desc">Highest Rated</option>
          </select>
        </div>

        {/* Clinic Listings */}
        {loading ? (
          <div className="flex items-center justify-center h-64">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
          </div>
        ) : (
          <div className="space-y-6">
            {filteredClinics.map((clinic) => (
              <div key={clinic.id} className="bg-white rounded-lg shadow-md overflow-hidden">
                <div className="md:flex">
                  {/* Clinic Image */}
                  <div className="md:w-64 h-48 bg-gray-200 flex items-center justify-center">
                    {clinic.image ? (
                      <img src={clinic.image} alt={clinic.name} className="w-full h-full object-cover" />
                    ) : (
                      <span className="text-gray-400">Clinic Image</span>
                    )}
                  </div>

                  {/* Clinic Details */}
                  <div className="flex-1 p-6">
                    <h2 className="text-2xl font-bold text-gray-800 mb-3">{clinic.name}</h2>
                    
                    <div className="flex flex-wrap gap-4 mb-3 text-sm text-gray-600">
                      <span className="flex items-center">
                        📍 {clinic.distance}
                      </span>
                      <span className="flex items-center">
                        🏢 {clinic.location}
                      </span>
                      <span className="flex items-center">
                        ⭐ {clinic.rating}
                      </span>
                    </div>

                    <p className="text-gray-700 mb-4">{clinic.description}</p>

                    <button
                      onClick={() => handleSendRequest(clinic)}
                      className="px-6 py-3 bg-accent-500 text-white rounded-lg hover:bg-accent-600 transition-colors font-semibold"
                    >
                      Send Request
                    </button>
                  </div>
                </div>
              </div>
            ))}

            {filteredClinics.length === 0 && (
              <div className="text-center py-12 bg-white rounded-lg shadow-md">
                <p className="text-gray-500 text-lg">No clinics found</p>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default FindClinic;
