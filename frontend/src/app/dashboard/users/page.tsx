// ================================
// CLEAN DASHBOARD USERS PAGE - NO OLD IMPORTS
// src/app/dashboard/users/page.tsx
// ================================
'use client';

import React from 'react';
import { useAuth } from '@/context/AuthContext';
import { useRouter } from 'next/navigation';
import { useEffect } from 'react';
import { Users, ShieldCheck } from 'lucide-react';

export default function DashboardUsersPage() {
  const { user, isAuthenticated, loading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!loading && !isAuthenticated) {
      router.push('/login');
      return;
    }
    
    // If admin, redirect to admin panel
    if (!loading && isAuthenticated && user?.role === 'admin') {
      router.push('/admin');
      return;
    }
    
    // If regular user, redirect to main dashboard
    if (!loading && isAuthenticated && user?.role !== 'admin') {
      router.push('/dashboard');
      return;
    }
  }, [isAuthenticated, loading, user, router]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">Loading...</p>
        </div>
      </div>
    );
  }

  if (!isAuthenticated || user?.role !== 'admin') {
    return null; // Will redirect
  }

  return (
    <div className="min-h-screen bg-gray-50 p-6">
      <div className="max-w-4xl mx-auto">
        <div className="bg-white rounded-lg shadow-md p-8 text-center">
          <ShieldCheck className="w-16 h-16 text-blue-500 mx-auto mb-4" />
          <h1 className="text-2xl font-bold text-gray-900 mb-4">Admin Access Required</h1>
          <p className="text-gray-600 mb-6">This page is only accessible to administrators.</p>
          <p className="text-sm text-gray-500 mb-6">
            Admin users should use the dedicated admin panel for user management.
          </p>
          <button
            onClick={() => router.push('/admin')}
            className="bg-blue-600 text-white px-6 py-2 rounded-md hover:bg-blue-700"
          >
            Go to Admin Panel
          </button>
        </div>
      </div>
    </div>
  );
}