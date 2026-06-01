import React, { useState, useEffect } from 'react';
import { useParams, useLocation, useNavigate } from 'react-router-dom';
import axios from 'axios';
import toast from 'react-hot-toast';
import { useAuth } from '../context/AuthContext';
import { format } from 'date-fns';

const API_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000/api';

const Subscription = () => {
  const { id } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [clinic, setClinic] = useState(location.state?.clinic || null);
  const [paymentInfo, setPaymentInfo] = useState({
    date: format(new Date(), 'MM/dd/yyyy'),
    checkupFee: 2000,
    kioskFee: 100,
  });
  const [receiptFile, setReceiptFile] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!clinic && id) {
      fetchClinic();
    }
  }, [id]);

  const fetchClinic = async () => {
    try {
      const response = await axios.get(`${API_URL}/admin/kiosks`);
      const kiosk = response.data.kiosks.find(k => k.id === parseInt(id));
      if (kiosk) {
        setClinic({
          id: kiosk.id,
          name: kiosk.name,
          location: kiosk.location || 'Central District',
          distance: '2.4km Away',
        });
      }
    } catch (error) {
      console.error('Failed to fetch clinic:', error);
    }
  };

  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      if (file.type.startsWith('image/') || file.type === 'application/pdf') {
        setReceiptFile(file);
        toast.success('Receipt file selected');
      } else {
        toast.error('Please select JPG, PNG, or PDF file');
      }
    }
  };

  const handleConfirmPayment = async () => {
    if (!receiptFile) {
      toast.error('Please upload payment receipt');
      return;
    }

    try {
      setLoading(true);
      
      // In a real app, you would upload the file and create a subscription request
      const formData = new FormData();
      formData.append('receipt', receiptFile);
      formData.append('clinicId', clinic.id);
      formData.append('checkupFee', paymentInfo.checkupFee);
      formData.append('kioskFee', paymentInfo.kioskFee);
      formData.append('date', paymentInfo.date);

      // For now, just simulate the request
      await new Promise(resolve => setTimeout(resolve, 1000));
      
      toast.success('Payment confirmed! Your request has been submitted.');
      toast.success('You will receive a confirmation message once approved.');
      
      // Navigate back or to a confirmation page
      setTimeout(() => {
        navigate('/dashboard');
      }, 2000);
    } catch (error) {
      console.error('Failed to confirm payment:', error);
      toast.error('Failed to process payment. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  if (!clinic) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
      </div>
    );
  }

  const totalAmount = paymentInfo.checkupFee + paymentInfo.kioskFee;

  return (
    <div className="min-h-screen bg-gray-50 p-6">
      <div className="max-w-4xl mx-auto">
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
          <h1 className="text-3xl font-bold text-gray-800">SUBSCRIPTION PAGE</h1>
        </div>

        {/* Hospital Information */}
        <div className="bg-white rounded-lg shadow-md p-6 mb-6">
          <div className="flex gap-6">
            <div className="w-48 h-48 bg-gray-200 rounded-lg flex items-center justify-center">
              <span className="text-gray-400">Clinic Image</span>
            </div>
            <div className="flex-1">
              <h2 className="text-2xl font-bold text-gray-800 mb-3">{clinic.name}</h2>
              <div className="flex gap-4 mb-3 text-sm text-gray-600">
                <span>📍 {clinic.distance}</span>
                <span>🏢 {clinic.location}</span>
              </div>
              <p className="text-gray-700 mb-4">
                {clinic.description || 'Healthcare facility providing comprehensive medical services and specialized care.'}
              </p>
              
              <div className="mb-4">
                <p className="font-semibold text-gray-800 mb-2">Specialists include Experts in:</p>
                <ul className="list-disc list-inside text-gray-700 space-y-1">
                  <li>Neurology</li>
                  <li>Neurosurgery</li>
                  <li>Pediatric Surgery</li>
                  <li>Cardiology</li>
                  <li>Oncology</li>
                  <li>Orthopedics</li>
                </ul>
              </div>

              <div className="flex items-center gap-4">
                <div className="w-24 h-24 bg-accent-500 rounded-full flex flex-col items-center justify-center text-white">
                  <span className="text-2xl font-bold">150</span>
                  <span className="text-xs">birr</span>
                  <span className="text-xs">Per consultation</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Appointment Instructions */}
        <div className="bg-yellow-50 border-l-4 border-yellow-500 p-4 mb-6 rounded">
          <p className="text-sm text-gray-800">
            <strong>Appointment Scheduling And Payment Notice:</strong> All payments are required for scheduling appointments. 
            Patients will receive a confirmation message once the request is approved. Appointment details will be sent via SMS. 
            Please upload a screenshot of the payment receipt. Requests will not be processed without payment confirmation.
          </p>
        </div>

        {/* Payment Details */}
        <div className="bg-white rounded-lg shadow-md p-6 mb-6">
          <div className="mb-6">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-lg font-semibold text-gray-800">Payment Info</h3>
              <button className="px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 text-sm">
                Upload
              </button>
            </div>
            <div className="space-y-2 text-gray-700">
              <p><strong>Date:</strong> {paymentInfo.date}</p>
              <p><strong>Checkup Fee:</strong> ETB {paymentInfo.checkupFee.toLocaleString()}</p>
              <p><strong>Kiosk Fee:</strong> ETB {paymentInfo.kioskFee} Per Use</p>
              <p className="text-lg font-bold text-gray-800 mt-3">
                <strong>Total:</strong> ETB {totalAmount.toLocaleString()}
              </p>
            </div>
          </div>

          <div className="mb-6">
            <h3 className="text-lg font-semibold text-gray-800 mb-4">Payment Method</h3>
            <div className="space-y-3">
              <div className="p-3 border rounded-lg">
                <p className="font-semibold text-gray-800">CBE</p>
                <p className="text-gray-600">1000121314155</p>
              </div>
              <div className="p-3 border rounded-lg">
                <p className="font-semibold text-gray-800">BOG</p>
                <p className="text-gray-600">12345678</p>
              </div>
              <div className="p-3 border rounded-lg">
                <p className="font-semibold text-gray-800">Telebirr</p>
                <p className="text-gray-600">098005754546460</p>
              </div>
            </div>
            <button className="w-full mt-4 px-4 py-3 bg-accent-500 text-white rounded-lg hover:bg-accent-600 transition-colors font-semibold">
              Confirm Payment At {clinic.name}
            </button>
            <p className="text-sm text-gray-600 mt-2 text-center">
              After Making The Payment, Please Upload The Receipt.
            </p>
          </div>

          <div>
            <h3 className="text-lg font-semibold text-gray-800 mb-4">Upload Bank Receipt</h3>
            <label className="block">
              <div className="w-full p-8 border-2 border-dashed border-gray-300 rounded-lg text-center cursor-pointer hover:border-accent-500 transition-colors">
                <input
                  type="file"
                  accept="image/jpeg,image/png,application/pdf"
                  onChange={handleFileChange}
                  className="hidden"
                />
                <div className="flex flex-col items-center">
                  <svg className="w-12 h-12 text-gray-400 mb-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
                  </svg>
                  <span className="text-accent-500 font-semibold">Upload Receipt</span>
                  <span className="text-sm text-gray-500 mt-1">Jpg, PNG or PDF</span>
                  {receiptFile && (
                    <span className="text-sm text-green-600 mt-2">✓ {receiptFile.name}</span>
                  )}
                </div>
              </div>
            </label>
          </div>
        </div>

        {/* Confirm Payment Button */}
        <button
          onClick={handleConfirmPayment}
          disabled={!receiptFile || loading}
          className="w-full px-6 py-4 bg-accent-500 text-white rounded-lg hover:bg-accent-600 transition-colors font-semibold text-lg disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {loading ? 'Processing...' : 'Confirm Payment'}
        </button>
      </div>
    </div>
  );
};

export default Subscription;
