// ================================
// src/app/register/page.tsx - NEW Register page
// ================================
'use client';

import { useGuestOnly } from '@/context/AuthContext';
import RegisterForm from '@/components/auth/RegisterForm';

export default function RegisterPage() {
  const { isLoading } = useGuestOnly(); // Redirects authenticated users

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center py-12 px-4">
      <RegisterForm />
    </div>
  );
}