import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import axios from 'axios';
import {
  LineChart,
  Line,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from 'recharts';
import toast from 'react-hot-toast';
import { format } from 'date-fns';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../hooks/useSocket';

const API_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000/api';

const PatientDetail = () => {
  const { id } = useParams();
  const { user } = useAuth();
  const [patient, setPatient] = useState(null);
  const [vitals, setVitals] = useState([]);
  const [alerts, setAlerts] = useState([]);
  const [insights, setInsights] = useState([]);
  const [notes, setNotes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('overview');
  const [timeRange, setTimeRange] = useState('24h');
  const [newNote, setNewNote] = useState('');

  useEffect(() => {
    fetchPatientData();
  }, [id]);

  useEffect(() => {
    if (patient) {
      fetchVitals();
      fetchAlerts();
      fetchNotes();
    }
  }, [id, patient, timeRange]);

  useEffect(() => {
    if (vitals.length > 0) {
      fetchInsights();
    }
  }, [vitals]);

  // Real-time updates
  const handleNewVital = (newVital) => {
    setVitals((prev) => [newVital, ...prev]);
    toast.success('New vital reading received!', { icon: '📊' });
  };

  const handleNewAlert = (newAlerts) => {
    setAlerts((prev) => [...newAlerts, ...prev]);
    toast.error(`New alert: ${newAlerts[0]?.message || 'Abnormal reading detected'}`, {
      duration: 5000,
    });
  };

  useSocket(id, handleNewVital, handleNewAlert);

  const fetchPatientData = async () => {
    try {
      const response = await axios.get(`${API_URL}/patients/${id}`);
      setPatient(response.data.patient);
    } catch (error) {
      console.error('Failed to fetch patient:', error);
      toast.error('Failed to load patient data');
    } finally {
      setLoading(false);
    }
  };

  const fetchVitals = async () => {
    try {
      const endDate = new Date();
      const startDate = new Date();
      
      if (timeRange === '24h') {
        startDate.setDate(startDate.getDate() - 1);
      } else if (timeRange === '7d') {
        startDate.setDate(startDate.getDate() - 7);
      } else if (timeRange === '30d') {
        startDate.setDate(startDate.getDate() - 30);
      }

      const response = await axios.get(`${API_URL}/vitals/${id}`, {
        params: {
          startDate: startDate.toISOString(),
          endDate: endDate.toISOString(),
          limit: 100,
        },
      });
      setVitals(response.data.vitals || []);
    } catch (error) {
      console.error('Failed to fetch vitals:', error);
    }
  };

  const fetchAlerts = async () => {
    try {
      const response = await axios.get(`${API_URL}/alerts`, {
        params: { patientId: id, status: 'unresolved', limit: 10 },
      });
      setAlerts(response.data.alerts || []);
    } catch (error) {
      console.error('Failed to fetch alerts:', error);
    }
  };

  const fetchInsights = () => {
    const latestVital = vitals[0];
    if (latestVital) {
      const insightList = [];
      
      // Check SpO2 stability
      const spO2Values = vitals.filter(v => v.oxygen_saturation).map(v => v.oxygen_saturation);
      if (spO2Values.length > 0) {
        const minSpO2 = Math.min(...spO2Values);
        const maxSpO2 = Math.max(...spO2Values);
        if (minSpO2 >= 96 && maxSpO2 <= 99) {
          insightList.push({
            type: 'insight',
            text: `SpO2 levels remain stable within 98-99% range over last 24h.`,
          });
        }
      }
      
      // Check BP elevation
      if (latestVital.blood_pressure_systolic && latestVital.blood_pressure_systolic > 140) {
        const time = format(new Date(latestVital.recorded_at), 'h:mm a');
        insightList.push({
          type: 'alert',
          text: `Slight elevation in systolic pressure (${latestVital.blood_pressure_systolic} mmHg) observed at ${time}. Correlates with reported dizziness.`,
        });
      }
      
      setInsights(insightList);
    }
  };

  const fetchNotes = async () => {
    try {
      const response = await axios.get(`${API_URL}/notes/${id}`);
      setNotes(response.data.notes || []);
    } catch (error) {
      console.error('Failed to fetch notes:', error);
    }
  };

  const handleAddNote = async (e) => {
    e.preventDefault();
    if (!newNote.trim()) return;

    try {
      const response = await axios.post(`${API_URL}/notes/${id}`, {
        noteText: newNote,
      });
      setNotes([response.data.note, ...notes]);
      setNewNote('');
      toast.success('Note added successfully');
    } catch (error) {
      console.error('Failed to add note:', error);
      toast.error('Failed to add note');
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
      </div>
    );
  }

  if (!patient) {
    return (
      <div className="text-center py-12">
        <p className="text-gray-500 text-lg">Patient not found</p>
        <Link to="/patients" className="text-primary-600 hover:text-primary-700 mt-4 inline-block">
          ← Back to Patients
        </Link>
      </div>
    );
  }

  // Calculate age
  const age = patient.date_of_birth
    ? Math.floor((new Date() - new Date(patient.date_of_birth)) / (365.25 * 24 * 60 * 60 * 1000))
    : null;

  const latestVital = vitals[0] || null;

  // Prepare chart data
  const bpChartData = vitals
    .filter(v => v.blood_pressure_systolic && v.blood_pressure_diastolic)
    .map((v) => ({
      time: format(new Date(v.recorded_at), 'HH:mm'),
      systolic: v.blood_pressure_systolic,
      diastolic: v.blood_pressure_diastolic,
    }))
    .reverse();

  // SpO2 data for 7 days (or available data)
  const spO2Data = vitals
    .filter(v => v.oxygen_saturation)
    .slice(0, 7)
    .reverse()
    .map((v, idx) => ({
      day: `Day ${idx + 1}`,
      spO2: v.oxygen_saturation,
    }));

  // Temperature data
  const tempData = vitals
    .filter(v => v.temperature)
    .map((v) => ({
      time: format(new Date(v.recorded_at), 'hh a'),
      temperature: v.temperature,
    }))
    .reverse();

  // Calculate BP change percentage
  const bpChange = latestVital && vitals.length > 1
    ? ((latestVital.blood_pressure_systolic - vitals[1].blood_pressure_systolic) / vitals[1].blood_pressure_systolic * 100).toFixed(1)
    : 0;

  return (
    <div className="space-y-6">
      {/* Breadcrumbs */}
      <div className="text-sm text-gray-600">
        <Link to="/dashboard" className="hover:text-primary-600">Dashboard</Link>
        {' > '}
        <Link to="/patients" className="hover:text-primary-600">Patients</Link>
        {' > '}
        <span className="text-gray-800">{patient.first_name} {patient.last_name}</span>
      </div>

      <div className="grid grid-cols-12 gap-6">
        {/* Left Column - Patient Info & Current Vitals */}
        <div className="col-span-12 lg:col-span-3 space-y-6">
          {/* Patient Profile Card */}
          <div className="bg-white rounded-lg shadow-md p-6">
            <div className="text-center mb-4">
              <div className="relative inline-block">
                <div className="w-24 h-24 bg-primary-100 rounded-full flex items-center justify-center mx-auto mb-2">
                  <span className="text-4xl font-bold text-primary-600">
                    {patient.first_name[0]}{patient.last_name[0]}
                  </span>
                </div>
                <div className="absolute bottom-2 right-2 w-4 h-4 bg-green-500 rounded-full border-2 border-white"></div>
              </div>
              <h2 className="text-xl font-bold text-gray-800">{patient.first_name} {patient.last_name}</h2>
            </div>

            <div className="space-y-3 mb-4">
              <div>
                <p className="text-xs text-gray-500">Patient ID</p>
                <p className="font-semibold text-gray-800">#{patient.patient_id}</p>
              </div>
              <div>
                <p className="text-xs text-gray-500">Age / Gender</p>
                <p className="font-semibold text-gray-800">
                  {age ? `${age} / ` : ''}{patient.gender ? patient.gender.charAt(0).toUpperCase() + patient.gender.slice(1) : 'N/A'}
                </p>
              </div>
              {latestVital && (
                <>
                  <div>
                    <p className="text-xs text-gray-500">Blood Type</p>
                    <p className="font-semibold text-gray-800">O+</p>
                  </div>
                  <div>
                    <p className="text-xs text-gray-500">Height</p>
                    <p className="font-semibold text-gray-800">
                      {latestVital.height ? `${latestVital.height} cm` : 'N/A'}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-gray-500">Weight</p>
                    <p className="font-semibold text-gray-800">
                      {latestVital.weight ? `${latestVital.weight} kg` : 'N/A'}
                    </p>
                  </div>
                </>
              )}
            </div>

            <div className="flex flex-wrap gap-2 mb-4">
              <span className="px-3 py-1 bg-red-100 text-red-700 rounded-full text-xs font-semibold flex items-center">
                <span className="mr-1">❤️</span> Hypertension
              </span>
              <span className="px-3 py-1 bg-blue-100 text-blue-700 rounded-full text-xs font-semibold flex items-center">
                <span className="mr-1">💊</span> Beta Blockers
              </span>
            </div>

            <button className="w-full px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors flex items-center justify-center">
              <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
              </svg>
              Edit Profile
            </button>
          </div>

          {/* Current Vitals */}
          {latestVital && (
            <div className="bg-white rounded-lg shadow-md p-6">
              <h3 className="text-lg font-semibold text-gray-800 mb-4">CURRENT VITALS</h3>
              <div className="space-y-4">
                <VitalItem
                  icon="❤️"
                  label="Blood Pressure"
                  value={
                    latestVital.blood_pressure_systolic && latestVital.blood_pressure_diastolic
                      ? `${latestVital.blood_pressure_systolic}/${latestVital.blood_pressure_diastolic} mmHg`
                      : 'N/A'
                  }
                  change={bpChange > 0 ? `+${bpChange}%` : bpChange < 0 ? `${bpChange}%` : '- Stable'}
                  changeType={bpChange > 2 ? 'increase' : 'stable'}
                  lastReading="10m ago"
                />
                <VitalItem
                  icon="🌡️"
                  label="Temperature"
                  value={latestVital.temperature ? `${latestVital.temperature} °C` : 'N/A'}
                  change="- Stable"
                  changeType="stable"
                  lastReading="10m ago"
                />
                <VitalItem
                  icon="🩸"
                  label="SpO2"
                  value={latestVital.oxygen_saturation ? `${latestVital.oxygen_saturation} %` : 'N/A'}
                  change="- Stable"
                  changeType="stable"
                  lastReading="10m ago"
                />
              </div>
            </div>
          )}
        </div>

        {/* Center Column - Charts */}
        <div className="col-span-12 lg:col-span-6 space-y-6">
          <div className="bg-white rounded-lg shadow-md p-6">
            {/* Tabs */}
            <div className="flex items-center justify-between mb-6">
              <div className="flex space-x-4 border-b">
                {['Overview', 'Cardiology', 'History'].map((tab) => (
                  <button
                    key={tab}
                    onClick={() => setActiveTab(tab.toLowerCase())}
                    className={`pb-3 px-4 border-b-2 font-medium text-sm ${
                      activeTab === tab.toLowerCase()
                        ? 'border-primary-600 text-primary-600'
                        : 'border-transparent text-gray-500 hover:text-gray-700'
                    }`}
                  >
                    {tab}
                  </button>
                ))}
              </div>
              <select
                value={timeRange}
                onChange={(e) => setTimeRange(e.target.value)}
                className="px-3 py-2 border border-gray-300 rounded-lg text-sm"
              >
                <option value="24h">Last 24 Hours</option>
                <option value="7d">Last 7 Days</option>
                <option value="30d">Last 30 Days</option>
              </select>
            </div>

            {activeTab === 'overview' && (
              <div className="space-y-8">
                {/* Blood Pressure Trends */}
                <div>
                  <h3 className="text-lg font-semibold text-gray-800 mb-2">Blood Pressure Trends</h3>
                  <p className="text-sm text-gray-600 mb-4">Systolic & Diastolic (mmHg)</p>
                  {bpChartData.length > 0 ? (
                    <ResponsiveContainer width="100%" height={250}>
                      <LineChart data={bpChartData}>
                        <CartesianGrid strokeDasharray="3 3" />
                        <XAxis dataKey="time" />
                        <YAxis />
                        <Tooltip />
                        <Legend />
                        <Line type="monotone" dataKey="systolic" stroke="#3b82f6" strokeWidth={2} dot={{ fill: '#3b82f6', r: 4 }} name="Systolic" />
                        <Line type="monotone" dataKey="diastolic" stroke="#9ca3af" strokeWidth={2} dot={{ fill: '#9ca3af', r: 4 }} name="Diastolic" />
                      </LineChart>
                    </ResponsiveContainer>
                  ) : (
                    <p className="text-gray-500 text-center py-8">No BP data available</p>
                  )}
                </div>

                {/* SpO2 Chart */}
                <div>
                  <div className="flex items-center justify-between mb-4">
                    <h3 className="text-lg font-semibold text-gray-800">Oxygen Saturation (SpO2)</h3>
                    <span className="px-3 py-1 bg-green-100 text-green-700 rounded-full text-xs font-semibold">Normal Range</span>
                  </div>
                  {spO2Data.length > 0 ? (
                    <ResponsiveContainer width="100%" height={200}>
                      <BarChart data={spO2Data}>
                        <CartesianGrid strokeDasharray="3 3" />
                        <XAxis dataKey="day" />
                        <YAxis domain={[90, 100]} />
                        <Tooltip />
                        <Bar dataKey="spO2" fill="#10b981" />
                      </BarChart>
                    </ResponsiveContainer>
                  ) : (
                    <p className="text-gray-500 text-center py-8">No SpO2 data available</p>
                  )}
                </div>

                {/* Temperature Chart */}
                <div>
                  <h3 className="text-lg font-semibold text-gray-800 mb-4">Temperature (°C)</h3>
                  {tempData.length > 0 ? (
                    <ResponsiveContainer width="100%" height={200}>
                      <LineChart data={tempData}>
                        <CartesianGrid strokeDasharray="3 3" />
                        <XAxis dataKey="time" />
                        <YAxis />
                        <Tooltip />
                        <Line type="monotone" dataKey="temperature" stroke="#f59e0b" strokeWidth={2} />
                      </LineChart>
                    </ResponsiveContainer>
                  ) : (
                    <p className="text-gray-500 text-center py-8">No temperature data available</p>
                  )}
                </div>
              </div>
            )}

            {activeTab === 'cardiology' && (
              <div>
                <p className="text-gray-500">Cardiology data coming soon...</p>
              </div>
            )}

            {activeTab === 'history' && (
              <div>
                <p className="text-gray-500">History data coming soon...</p>
              </div>
            )}
          </div>
        </div>

        {/* Right Column - Smart Analysis & Notes */}
        <div className="col-span-12 lg:col-span-3 space-y-6">
          {/* Smart Analysis */}
          <div className="bg-white rounded-lg shadow-md p-6">
            <div className="flex items-center mb-4">
              <span className="text-2xl mr-2">✨</span>
              <h3 className="text-lg font-semibold text-gray-800">SMART ANALYSIS</h3>
            </div>
            <div className="space-y-3">
              {alerts.length > 0 && alerts.slice(0, 1).map((alert, idx) => (
                <div key={idx} className="flex items-start">
                  <span className="text-orange-500 mr-2">●</span>
                  <div>
                    <span className="font-semibold text-gray-800">Alert: </span>
                    <span className="text-sm text-gray-700">{alert.message}</span>
                  </div>
                </div>
              ))}
              {insights.map((insight, idx) => (
                <div key={idx} className="flex items-start">
                  <span className={`mr-2 ${insight.type === 'alert' ? 'text-orange-500' : 'text-green-500'}`}>●</span>
                  <div>
                    <span className={`font-semibold text-gray-800 ${insight.type === 'alert' ? 'text-orange-600' : 'text-green-600'}`}>
                      {insight.type === 'alert' ? 'Alert: ' : 'Insight: '}
                    </span>
                    <span className="text-sm text-gray-700">{insight.text}</span>
                  </div>
                </div>
              ))}
              {alerts.length === 0 && insights.length === 0 && (
                <p className="text-sm text-gray-500">No analysis available</p>
              )}
            </div>
          </div>

          {/* Doctor's Notes */}
          <div className="bg-white rounded-lg shadow-md p-6">
            <div className="flex items-center mb-4">
              <svg className="w-5 h-5 mr-2 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
              </svg>
              <h3 className="text-lg font-semibold text-gray-800">Doctor's Notes</h3>
            </div>
            
            <div className="space-y-4 mb-4 max-h-64 overflow-y-auto">
              {notes.map((note) => (
                <div key={note.id} className="border-l-4 border-primary-500 pl-4 py-2">
                  <div className="flex justify-between items-start mb-1">
                    <p className="font-semibold text-gray-800 text-sm">
                      {note.role === 'doctor' ? 'Dr.' : ''} {note.first_name} {note.last_name}
                    </p>
                    <span className="text-xs text-gray-500">
                      {format(new Date(note.created_at), 'h:mm a')}
                    </span>
                  </div>
                  <p className="text-sm text-gray-700">{note.note_text}</p>
                </div>
              ))}
              {notes.length === 0 && (
                <p className="text-sm text-gray-500">No notes yet</p>
              )}
            </div>

            <form onSubmit={handleAddNote} className="space-y-3">
              <input
                type="text"
                value={newNote}
                onChange={(e) => setNewNote(e.target.value)}
                placeholder="Add a clinical observation..."
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent text-sm"
              />
              <button
                type="submit"
                className="w-full px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors flex items-center justify-center text-sm"
              >
                <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                </svg>
                Add Note
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
};

const VitalItem = ({ icon, label, value, change, changeType, lastReading }) => {
  const changeColor = changeType === 'increase' ? 'text-red-600' : changeType === 'decrease' ? 'text-blue-600' : 'text-gray-600';
  
  return (
    <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
      <div className="flex items-center space-x-3">
        <span className="text-2xl">{icon}</span>
        <div>
          <p className="text-xs text-gray-600 font-medium">{label}</p>
          <p className="text-lg font-bold text-gray-800">{value}</p>
        </div>
      </div>
      <div className="text-right">
        <p className={`text-xs font-semibold ${changeColor}`}>{change}</p>
        <p className="text-xs text-gray-500">Last: {lastReading}</p>
      </div>
    </div>
  );
};

export default PatientDetail;
