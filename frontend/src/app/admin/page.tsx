// ================================
// FIXED: src/app/admin/page.tsx - Clean admin access check
// ================================
'use client';

import { useAuth } from '@/context/AuthContext';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import AdminPanel from '@/components/admin/AdminPanel';

export default function AdminPage() {
  const { user, loading, isAdmin } = useAuth();
  const router = useRouter();
  const [adminVerified, setAdminVerified] = useState(false);
  const [checking, setChecking] = useState(true);

  useEffect(() => {
    const checkAccess = async () => {
      // Wait for auth to load
      if (loading) return;
      
      // Redirect to login if not authenticated
      if (!user) {
        router.push('/login');
        return;
      }
      
      // Redirect to dashboard if not admin
      if (!isAdmin) {
        router.push('/dashboard');
        return;
      }

      // ✅ FIXED: Verify admin access with backend
      try {
        const token = localStorage.getItem('auth_token');
        const response = await fetch('http://localhost:5000/api/v1/admin/dashboard', {
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json'
          }
        });

        if (response.ok) {
          setAdminVerified(true);
        } else {
          router.push('/login');
        }
      } catch (error) {
        console.error('Admin verification failed:', error);
        router.push('/login');
      } finally {
        setChecking(false);
      }
    };

    checkAccess();
  }, [user, loading, isAdmin, router]);

  // Show loading while checking
  if (loading || checking) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">Verifying admin access...</p>
        </div>
      </div>
    );
  }

  // Show admin panel if verified
  if (adminVerified) {
    return <AdminPanel />;
  }

  // Fallback (shouldn't reach here due to redirects)
  return null;
}