import React, { createContext, useContext, useState, useCallback } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

const ThemeContext = createContext();
export const useTheme = () => useContext(ThemeContext);

export const THEMES = {
    light: {
        mode: 'light',
        bg:          '#F0F4F8',
        card:        '#FFFFFF',
        cardBorder:  '#E2E8F0',
        text:        '#1E293B',
        textSub:     '#64748B',
        textMuted:   '#94A3B8',
        inputBg:     '#F5F7FA',
        inputBorder: '#E0E6ED',
        tabBar:      '#FFFFFF',
        tabBorder:   '#E2E8F0',
        header:      null,       // role-specific
        divider:     '#F1F5F9',
    },
    dark: {
        mode: 'dark',
        bg:          '#0F172A',
        card:        '#1E293B',
        cardBorder:  '#334155',
        text:        '#F1F5F9',
        textSub:     '#94A3B8',
        textMuted:   '#64748B',
        inputBg:     '#0F172A',
        inputBorder: '#334155',
        tabBar:      '#1E293B',
        tabBorder:   '#334155',
        header:      null,
        divider:     '#334155',
    },
};

export const ThemeProvider = ({ children }) => {
    const [isDark, setIsDark] = useState(false);

    const toggleTheme = useCallback(async (val) => {
        const next = val !== undefined ? val : !isDark;
        setIsDark(next);
        await AsyncStorage.setItem('theme', next ? 'dark' : 'light');
    }, [isDark]);

    React.useEffect(() => {
        AsyncStorage.getItem('theme').then(v => { if (v === 'dark') setIsDark(true); });
    }, []);

    const theme = isDark ? THEMES.dark : THEMES.light;

    return (
        <ThemeContext.Provider value={{ theme, isDark, toggleTheme }}>
            {children}
        </ThemeContext.Provider>
    );
};
