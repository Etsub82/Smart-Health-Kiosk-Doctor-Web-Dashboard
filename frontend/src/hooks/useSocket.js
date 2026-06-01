import { useEffect, useRef } from 'react';
import { io } from 'socket.io-client';

const SOCKET_URL = process.env.REACT_APP_SOCKET_URL || 'http://localhost:5000';

export const useSocket = (patientId, onNewVital, onNewAlert) => {
  const socketRef = useRef(null);

  useEffect(() => {
    // Connect to socket
    socketRef.current = io(SOCKET_URL, {
      transports: ['websocket', 'polling'],
    });

    const socket = socketRef.current;

    socket.on('connect', () => {
      console.log('Connected to server');
      if (patientId) {
        socket.emit('subscribe-patient', patientId);
      }
    });

    socket.on('disconnect', () => {
      console.log('Disconnected from server');
    });

    // Listen for new vitals
    if (onNewVital) {
      socket.on('new-vital', (vital) => {
        if (vital.patient_id === parseInt(patientId)) {
          onNewVital(vital);
        }
      });
    }

    // Listen for new alerts
    if (onNewAlert) {
      socket.on('new-alert', (data) => {
        if (data.patientId === parseInt(patientId)) {
          onNewAlert(data.alerts);
        }
      });
    }

    return () => {
      if (patientId) {
        socket.emit('unsubscribe-patient', patientId);
      }
      socket.disconnect();
    };
  }, [patientId, onNewVital, onNewAlert]);

  return socketRef.current;
};
