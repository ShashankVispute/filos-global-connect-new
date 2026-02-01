import React, { createContext, useContext, useState, useCallback, ReactNode } from 'react';

interface KidsModeSettings {
  isEnabled: boolean;
  pin: string;
  screenTimeLimit: number; // in minutes
  screenTimeUsed: number;
  allowedCategories: string[];
  parentEmail: string;
}

interface KidsModeContextType {
  settings: KidsModeSettings;
  isKidsModeActive: boolean;
  toggleKidsMode: (pin?: string) => boolean;
  setPin: (pin: string) => void;
  updateScreenTime: (minutes: number) => void;
  resetScreenTime: () => void;
  setScreenTimeLimit: (minutes: number) => void;
  setParentEmail: (email: string) => void;
  isScreenTimeLimitReached: boolean;
}

const defaultSettings: KidsModeSettings = {
  isEnabled: false,
  pin: '1234',
  screenTimeLimit: 60,
  screenTimeUsed: 0,
  allowedCategories: ['educational', 'creative', 'games'],
  parentEmail: '',
};

const KidsModeContext = createContext<KidsModeContextType | null>(null);

export const useKidsMode = () => {
  const context = useContext(KidsModeContext);
  if (!context) {
    throw new Error('useKidsMode must be used within KidsModeProvider');
  }
  return context;
};

interface KidsModeProviderProps {
  children: ReactNode;
}

export const KidsModeProvider: React.FC<KidsModeProviderProps> = ({ children }) => {
  const [settings, setSettings] = useState<KidsModeSettings>(() => {
    const saved = localStorage.getItem('kidsModeSetting');
    return saved ? JSON.parse(saved) : defaultSettings;
  });

  const [isKidsModeActive, setIsKidsModeActive] = useState(false);

  const saveSettings = useCallback((newSettings: KidsModeSettings) => {
    setSettings(newSettings);
    localStorage.setItem('kidsModeSetting', JSON.stringify(newSettings));
  }, []);

  const toggleKidsMode = useCallback((pin?: string) => {
    if (isKidsModeActive) {
      // Exiting Kids Mode requires PIN
      if (pin === settings.pin) {
        setIsKidsModeActive(false);
        return true;
      }
      return false;
    } else {
      // Entering Kids Mode
      setIsKidsModeActive(true);
      return true;
    }
  }, [isKidsModeActive, settings.pin]);

  const setPin = useCallback((pin: string) => {
    saveSettings({ ...settings, pin });
  }, [settings, saveSettings]);

  const updateScreenTime = useCallback((minutes: number) => {
    saveSettings({ ...settings, screenTimeUsed: settings.screenTimeUsed + minutes });
  }, [settings, saveSettings]);

  const resetScreenTime = useCallback(() => {
    saveSettings({ ...settings, screenTimeUsed: 0 });
  }, [settings, saveSettings]);

  const setScreenTimeLimit = useCallback((minutes: number) => {
    saveSettings({ ...settings, screenTimeLimit: minutes });
  }, [settings, saveSettings]);

  const setParentEmail = useCallback((email: string) => {
    saveSettings({ ...settings, parentEmail: email });
  }, [settings, saveSettings]);

  const isScreenTimeLimitReached = settings.screenTimeUsed >= settings.screenTimeLimit;

  const value: KidsModeContextType = {
    settings,
    isKidsModeActive,
    toggleKidsMode,
    setPin,
    updateScreenTime,
    resetScreenTime,
    setScreenTimeLimit,
    setParentEmail,
    isScreenTimeLimitReached,
  };

  return (
    <KidsModeContext.Provider value={value}>
      {children}
    </KidsModeContext.Provider>
  );
};
