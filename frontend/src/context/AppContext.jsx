import React, { createContext, useContext, useState, useEffect } from 'react';
import { translations } from '../utils/translations';
import { authService } from '../services/authService';

const AppContext = createContext(null);

export function AppProvider({ children }) {
  // Language State: 'en' | 'ta'
  const [language, setLanguage] = useState(() => {
    return localStorage.getItem('lifelink_lang') || 'en';
  });

  // Accessibility States
  const [highContrast, setHighContrast] = useState(() => {
    return localStorage.getItem('lifelink_contrast') === 'high';
  });

  const [fontSize, setFontSize] = useState(() => {
    return localStorage.getItem('lifelink_fontsize') || 'normal'; // 'normal' | 'large' | 'xlarge'
  });

  // Auth User & Token State
  const [user, setUser] = useState(() => {
    try {
      const savedUser = localStorage.getItem('lifelink_user');
      return savedUser ? JSON.parse(savedUser) : null;
    } catch {
      return null;
    }
  });

  const [token, setToken] = useState(() => {
    return localStorage.getItem('lifelink_token') || null;
  });

  const [authChecking, setAuthChecking] = useState(() => Boolean(localStorage.getItem('lifelink_token')));

  // Toast Notification State
  const [toast, setToast] = useState(null);

  // Verify persisted session token with backend on mount
  useEffect(() => {
    const savedToken = localStorage.getItem('lifelink_token');
    if (!savedToken) {
      setAuthChecking(false);
      return;
    }
    authService.getCurrentUser()
      .then((freshUser) => {
        setUser(freshUser);
        localStorage.setItem('lifelink_user', JSON.stringify(freshUser));
      })
      .catch(() => {
        setUser(null);
        setToken(null);
        localStorage.removeItem('lifelink_user');
        localStorage.removeItem('lifelink_token');
      })
      .finally(() => {
        setAuthChecking(false);
      });
  }, []);

  // Sync Language
  useEffect(() => {
    localStorage.setItem('lifelink_lang', language);
  }, [language]);

  // Sync Accessibility to HTML element classes
  useEffect(() => {
    localStorage.setItem('lifelink_contrast', highContrast ? 'high' : 'normal');
    if (highContrast) {
      document.documentElement.classList.add('high-contrast-mode');
    } else {
      document.documentElement.classList.remove('high-contrast-mode');
    }
  }, [highContrast]);

  useEffect(() => {
    localStorage.setItem('lifelink_fontsize', fontSize);
    document.documentElement.classList.remove('font-scale-large', 'font-scale-xlarge');
    if (fontSize === 'large') {
      document.documentElement.classList.add('font-scale-large');
    } else if (fontSize === 'xlarge') {
      document.documentElement.classList.add('font-scale-xlarge');
    }
  }, [fontSize]);

  const toggleLanguage = () => {
    setLanguage((prev) => (prev === 'en' ? 'ta' : 'en'));
  };

  const toggleContrast = () => {
    setHighContrast((prev) => !prev);
  };

  const cycleFontSize = () => {
    setFontSize((prev) => {
      if (prev === 'normal') return 'large';
      if (prev === 'large') return 'xlarge';
      return 'normal';
    });
  };

  const t = (key) => {
    const dict = translations[language] || translations.en;
    return dict[key] || translations.en[key] || key;
  };

  const login = (userData, authToken) => {
    setUser(userData);
    setToken(authToken);
    localStorage.setItem('lifelink_user', JSON.stringify(userData));
    localStorage.setItem('lifelink_token', authToken);
    showToast(`Welcome back, ${userData.full_name}!`, 'success');
  };

  const logout = () => {
    setUser(null);
    setToken(null);
    localStorage.removeItem('lifelink_user');
    localStorage.removeItem('lifelink_token');
    showToast('You have been safely signed out.', 'info');
  };

  const showToast = (message, type = 'info', duration = 4000) => {
    setToast({ message, type });
    setTimeout(() => {
      setToast(null);
    }, duration);
  };

  return (
    <AppContext.Provider
      value={{
        language,
        setLanguage,
        toggleLanguage,
        t,
        highContrast,
        toggleContrast,
        fontSize,
        cycleFontSize,
        user,
        token,
        authChecking,
        login,
        logout,
        toast,
        showToast,
      }}
    >
      <div className={highContrast ? 'contrast-125' : ''}>
        {children}
      </div>
    </AppContext.Provider>
  );
}

export function useApp() {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error('useApp must be used within an AppProvider');
  }
  return context;
}

export default AppContext;
