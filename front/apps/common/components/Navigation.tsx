import React, { useState, useEffect } from 'react';
import { NavLink, Link } from 'react-router-dom';
import { Div, vars } from '@shared/bridges/UIBridge'
import { getSystemTheme, setThemeMode } from '@shared/components/ui-brick/variables';
import { db } from '../../services/db';
import { supabase } from '../../services/supabaseClient';
import { openLoginModal } from '../../services/authModal';

import './analysisSearch.css';

export const analysisSearchSlotId = 'analysis-search-slot';
export const analysisNavigationSlotId = 'analysis-navigation-slot';

interface NavItemData {
    name: string;
    path: string;
    action?: 'login' | 'account';
}

const Navigation = () => {
    const [isLoggedIn, setIsLoggedIn] = useState(false);
    const [themeMode, setCurrentThemeMode] = useState<'light' | 'dark'>(getSystemTheme);

    useEffect(() => {
        // 초기 로그인 상태 확인
        db.getCurrentUser().then(user => setIsLoggedIn(!!user));

        // 인증 상태 변화 감지 리스너 등록
        const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
            setIsLoggedIn(!!session);
        });

        return () => subscription.unsubscribe();
    }, []);

    const navItems: NavItemData[] = [
        { name: '선수 분석', path: '/player' },
        { name: '리그 분석', path: '/league' },
        { name: '라인업 분석', path: '/lineup' },
        isLoggedIn
            ? { name: '계정', path: '/account', action: 'account' }
            : { name: '로그인', path: '/', action: 'login' },
    ];

    return (
        <nav aria-label="주 내비게이션" style={styles.navContainer}>
            <Div className="navigation-content" style={styles.navContent}>
                <style>
                    {`.hide-scrollbar::-webkit-scrollbar { display: none; }`}
                </style>
                <Div className="navigation-brand" style={styles.brandContainer}>
                    <Link to="/" style={styles.brandLink}>Sit-Val</Link>
                    <div id={analysisSearchSlotId} />
                    <div id={analysisNavigationSlotId} style={{ minWidth: 0 }} />
                </Div>
                <Div className="hide-scrollbar navigation-links" style={styles.scrollContainer}>
                    <Div className="navigation-link-items" style={styles.navLinksContainer}>
                        {navItems.map((item) => (
                            <NavItem key={item.path} item={item} />
                        ))}
                        <button
                            type="button"
                            aria-label={themeMode === 'dark' ? '라이트 모드로 변경' : '다크 모드로 변경'}
                            title={themeMode === 'dark' ? '라이트 모드' : '다크 모드'}
                            onClick={() => {
                                const nextMode = themeMode === 'dark' ? 'light' : 'dark';
                                setThemeMode(nextMode);
                                setCurrentThemeMode(nextMode);
                            }}
                            style={styles.iconButton}
                        >
                            <ThemeIcon mode={themeMode} />
                        </button>
                    </Div>
                </Div>
            </Div>
        </nav>
    );
};

interface NavItemProps {
    item: NavItemData;
}

const NavItem = ({ item }: NavItemProps) => {
    const [isHovered, setIsHovered] = useState(false);

    const handleClick = (event: React.MouseEvent<HTMLAnchorElement>) => {
        if (item.action !== 'login') return;
        event.preventDefault();
        openLoginModal();
    };

    return (
        <NavLink
            to={item.path}
            aria-label={item.action ? item.name : undefined}
            title={item.action ? item.name : undefined}
            style={({ isActive }: { isActive: boolean }) => ({
                ...(item.action ? styles.iconLink : styles.navLink),
                ...(isActive ? styles.navLinkActive : {}),
                ...(isHovered ? styles.navLinkHover : {}),
            })}
            onMouseEnter={() => setIsHovered(true)}
            onMouseLeave={() => setIsHovered(false)}
            onClick={handleClick}
        >
            {item.action ? <AccountIcon /> : item.name}
        </NavLink>
    );
};

function AccountIcon() {
    return (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <circle cx="12" cy="8" r="3.5" />
            <path d="M5 20c.7-3.1 3.2-5 7-5s6.3 1.9 7 5" />
        </svg>
    );
}

function ThemeIcon({ mode }: { mode: 'light' | 'dark' }) {
    return mode === 'dark' ? (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <circle cx="12" cy="12" r="4" />
            <path d="M12 2v2m0 16v2M4.93 4.93l1.42 1.42m11.3 11.3 1.42 1.42M2 12h2m16 0h2M4.93 19.07l1.42-1.42m11.3-11.3 1.42-1.42" />
        </svg>
    ) : (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M20.5 15.2A8.5 8.5 0 0 1 8.8 3.5 8.5 8.5 0 1 0 20.5 15.2Z" />
        </svg>
    );
}

const styles: Record<string, React.CSSProperties> = {
    navContainer: {
        position: 'sticky',
        flexShrink: 0,
        top: 0,
        left: 0,
        right: 0,
        width: '100%',
        maxWidth: '100vw',
        boxSizing: 'border-box',
        backgroundColor: 'transparent',
        color: 'var(--panel-text)',
        fontSize: '15px',
        margin: 0,
        zIndex: 2000,
        transition: 'transform 0.5s ease',
        padding: '10px 0',
    },
    navContent: {
        padding: '0 20px',
        width: '100%',
        boxSizing: 'border-box',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        flexWrap: 'nowrap',
        gap: '16px'
    },
    brandContainer: {
        display: 'flex',
        alignItems: 'center',
        minWidth: 0,
    },
    brandLink: {
        flexShrink: 0,
        whiteSpace: 'nowrap',
        textDecoration: 'none',
        color: 'inherit',
        fontWeight: 'bold'
    },
    scrollContainer: {
        flex: 1,
        overflowX: 'auto',
        display: 'flex',
        scrollbarWidth: 'none',
        msOverflowStyle: 'none',
        WebkitMaskImage: 'linear-gradient(to right, transparent, black 30px, black calc(100% - 20px), transparent)',
        maskImage: 'linear-gradient(to right, transparent, black 30px, black calc(100% - 20px), transparent)',
        margin: '0 -20px 0 -30px',
        padding: '0 20px 0 30px'
    },
    navLinksContainer: {
        display: 'flex',
        gap: '8px',
        flexDirection: 'row',
        alignItems: 'center',
        width: 'max-content',
        flexShrink: 0,
    },
    navLink: {
        textDecoration: 'none',
        textAlign: 'center',
        color: 'inherit',
        padding: '2px 10px',
        whiteSpace: 'nowrap',
        transition: 'background-color 0.3s ease, color 0.3s ease',
    },
    iconLink: {
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        width: 32,
        height: 32,
        padding: 0,
        color: 'inherit',
        textDecoration: 'none',
        flexShrink: 0,
    },
    iconButton: {
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        width: 32,
        height: 32,
        padding: 0,
        margin: 0,
        background: 'transparent',
        color: 'inherit',
        cursor: 'pointer',
        flexShrink: 0,
    },
    navLinkActive: {
        color: vars.primary,
    },
    navLinkHover: {
        backgroundColor: 'rgba(255, 255, 255, 0.1)',
        borderRadius: '5px',
    }
};

export default Navigation;
