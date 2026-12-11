import React from 'react';
import { useApp } from '../context/AppContext';
import { AuthModal } from './AuthModal';

export const LoginModal: React.FC = () => {
  const { showAuthModal, setShowAuthModal } = useApp();
  return (
    <AuthModal
      isOpen={showAuthModal}
      onClose={() => setShowAuthModal(false)}
    />
  );
};
