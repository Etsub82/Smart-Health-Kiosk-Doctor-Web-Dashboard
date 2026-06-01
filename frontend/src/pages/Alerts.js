import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import { format } from 'date-fns';

const API_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000/api';

const Alerts = () => {
  const [alerts, setAlerts] = useState([]);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState({
    status: 'unresolved',
    severity: '',
  });
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState(null);

  useEffect(() => {
    fetchAlerts();
    fetchStats();
  }, [page, filters]);

  const fetchAlerts = async () => {
    try {
      setLoading(true);
      const params = {
        page,
        limit: 50,
        status: filters.status,
        ...(filters.severity && { severity: filters.severity }),
      };

      const response = await axios.get(`${API_URL}/alerts`, { params });
      setAlerts(response.data.alerts || []);
      setPagination(response.data.pagination);
    } catch (error) {
      console.error('Failed to fetch alerts:', error);
      toast.error('Failed to load alerts');
    } finally {
      setLoading(false);
    }
  };

  const fetchStats = async () => {
    try {
      const response = await axios.get(`${API_URL}/alerts/stats`);
      setStats(response.data.stats);
    } catch (error) {
      console.error('Failed to fetch alert stats:', error);
    }
  };

  const handleResolve = async (alertId) => {
    try {
      await axios.put(`${API_URL}/alerts/${alertId}/resolve`);
      toast.success('Alert resolved');
      fetchAlerts();
      fetchStats();
    } catch (error) {
      console.error('Failed to resolve alert:', error);
      toast.error('Failed to resolve alert');
    }
  };

  const getSeverityColor = (severity) => {
    switch (severity) {
      case 'critical':
        return 'bg-red-500 text-white';
      case 'high':
        return 'bg-orange-500 text-white';
      case 'medium':
        return 'bg-yellow-500 text-black';
      case 'low':
        return 'bg-blue-500 text-white';
      default:
        return 'bg-gray-500 text-white';
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-3xl font-bold text-gray-800">Alerts</h1>
      </div>

      {/* Stats Cards */}
      {stats && (
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
          <div className="bg-white rounded-lg shadow-md p-6">
            <p className="text-gray-600 text-sm font-medium">Unresolved</p>
            <p className="text-3xl font-bold text-gray-800 mt-2">{stats.unresolved_count || 0}</p>
          </div>
          <div className="bg-white rounded-lg shadow-md p-6">
            <p className="text-gray-600 text-sm font-medium">Critical</p>
            <p className="text-3xl font-bold text-red-600 mt-2">{stats.critical_count || 0}</p>
          </div>
          <div className="bg-white rounded-lg shadow-md p-6">
            <p className="text-gray-600 text-sm font-medium">High</p>
            <p className="text-3xl font-bold text-orange-600 mt-2">{stats.high_count || 0}</p>
          </div>
          <div className="bg-white rounded-lg shadow-md p-6">
            <p className="text-gray-600 text-sm font-medium">Resolved</p>
            <p className="text-3xl font-bold text-green-600 mt-2">{stats.resolved_count || 0}</p>
          </div>
        </div>
      )}

      {/* Filters */}
      <div className="bg-white rounded-lg shadow-md p-4">
        <div className="flex gap-4">
          <select
            value={filters.status}
            onChange={(e) => {
              setFilters({ ...filters, status: e.target.value });
              setPage(1);
            }}
            className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500"
          >
            <option value="unresolved">Unresolved</option>
            <option value="resolved">Resolved</option>
            <option value="all">All</option>
          </select>
          <select
            value={filters.severity}
            onChange={(e) => {
              setFilters({ ...filters, severity: e.target.value });
              setPage(1);
            }}
            className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500"
          >
            <option value="">All Severities</option>
            <option value="critical">Critical</option>
            <option value="high">High</option>
            <option value="medium">Medium</option>
            <option value="low">Low</option>
          </select>
        </div>
      </div>

      {/* Alerts List */}
      <div className="bg-white rounded-lg shadow-md overflow-hidden">
        {loading ? (
          <div className="flex items-center justify-center h-64">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
          </div>
        ) : alerts.length > 0 ? (
          <>
            <div className="divide-y">
              {alerts.map((alert) => (
                <div
                  key={alert.id}
                  className={`p-6 hover:bg-gray-50 transition-colors ${
                    alert.is_resolved ? 'opacity-60' : ''
                  }`}
                >
                  <div className="flex justify-between items-start">
                    <div className="flex-1">
                      <div className="flex items-center gap-3 mb-2">
                        <span
                          className={`px-3 py-1 rounded-full text-xs font-semibold capitalize ${getSeverityColor(
                            alert.severity
                          )}`}
                        >
                          {alert.severity}
                        </span>
                        {alert.is_resolved && (
                          <span className="px-3 py-1 rounded-full text-xs font-semibold bg-green-100 text-green-700">
                            Resolved
                          </span>
                        )}
                        <span className="text-sm text-gray-500">
                          {format(new Date(alert.created_at), 'MMM dd, yyyy HH:mm')}
                        </span>
                      </div>
                      <p className="font-semibold text-gray-800 mb-1">
                        {alert.patient_id ? (
                          <Link
                            to={`/patients/${alert.patient_id}`}
                            className="hover:text-primary-600"
                          >
                            {alert.first_name} {alert.last_name}
                          </Link>
                        ) : (
                          'Unknown Patient'
                        )}
                      </p>
                      <p className="text-gray-600">{alert.message}</p>
                      {alert.resolved_by_first_name && (
                        <p className="text-sm text-gray-500 mt-2">
                          Resolved by {alert.resolved_by_first_name} {alert.resolved_by_last_name} on{' '}
                          {format(new Date(alert.resolved_at), 'MMM dd, yyyy HH:mm')}
                        </p>
                      )}
                    </div>
                    {!alert.is_resolved && (
                      <button
                        onClick={() => handleResolve(alert.id)}
                        className="ml-4 px-4 py-2 bg-green-500 text-white rounded-lg hover:bg-green-600 transition-colors text-sm font-medium"
                      >
                        Resolve
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>

            {/* Pagination */}
            {pagination && pagination.totalPages > 1 && (
              <div className="px-6 py-4 border-t flex justify-between items-center">
                <p className="text-sm text-gray-600">
                  Showing {((page - 1) * 50) + 1} to {Math.min(page * 50, pagination.total)} of{' '}
                  {pagination.total} alerts
                </p>
                <div className="flex gap-2">
                  <button
                    onClick={() => setPage(page - 1)}
                    disabled={page === 1}
                    className="px-4 py-2 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    Previous
                  </button>
                  <button
                    onClick={() => setPage(page + 1)}
                    disabled={page >= pagination.totalPages}
                    className="px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    Next
                  </button>
                </div>
              </div>
            )}
          </>
        ) : (
          <div className="text-center py-12">
            <p className="text-gray-500 text-lg">No alerts found</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default Alerts;
