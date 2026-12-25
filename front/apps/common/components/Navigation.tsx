import React, { useCallback, useState, useEffect } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { Div, vars } from '@shared/bridges/UIBridge'
import { getSystemTheme, setThemeMode } from '@shared/components/ui-brick/variables';
import { db } from '../../services/db';
import { supabase } from '../../services/supabaseClient';
import { openLoginModal } from '../../services/authModal';

import { onOpenSearch } from '../../services/searchModal';
import { AnalysisSearch } from './AnalysisSearch';
import { CreateMenu } from './CreateMenu';
import { AccountIcon, HomeIcon, LoginIcon, ThemeIcon } from './NavigationIcons';
import { analysisNavigationSlotId, analysisSearchSlotId } from './navigationSlots';

import './analysisSearch.css';

interface NavItemData {
    name: string;
    path: string;
    action: 'login' | 'account';
}

const Navigation = () => {
    const [isLoggedIn, setIsLoggedIn] = useState<boolean | null>(null);
    const [isSearchOpen, setIsSearchOpen] = useState(false);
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

    useEffect(() => onOpenSearch(() => setIsSearchOpen(true)), []);
    const closeSearch = useCallback(() => setIsSearchOpen(false), []);

    const accountItem: NavItemData = isLoggedIn
        ? { name: '계정', path: '/account', action: 'account' }
        : { name: '로그인', path: '/', action: 'login' };

    return (
        <nav aria-label="주 내비게이션" style={styles.navContainer}>
            <Div className="navigation-content" style={styles.navContent}>
                <Div className="navigation-body">
                    <Div className="navigation-target">
                        <Link to="/" aria-label="홈" title="홈" style={styles.iconLink}><HomeIcon /></Link>
                        <div id={analysisNavigationSlotId} style={{ minWidth: 0 }} />
                    </Div>
                    <Div className="navigation-search">
                        <div id={analysisSearchSlotId} />
                        <button
                          type="button"
                          className="navigation-search-button"
                          aria-label="검색"
                          title="검색"
                          aria-controls={analysisSearchSlotId}
                          onClick={() => setIsSearchOpen(true)}
                          style={styles.iconButton}
                        >
                          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
                            <circle cx="10.8" cy="10.8" r="6.8" />
                            <path d="m16 16 4.5 4.5" />
                          </svg>
                        </button>
                    </Div>
                    <Div className="navigation-links">
                        <CreateMenu buttonStyle={styles.iconButton} />
                        <NavItem item={accountItem} isHidden={isLoggedIn === null} />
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
            <AnalysisSearch open={isSearchOpen} onClose={closeSearch} />
        </nav>
    );
};

interface NavItemProps {
    item: NavItemData;
    /** 로그인 여부를 확인하는 동안 자리만 남긴다. */
    isHidden: boolean;
}

const NavItem = ({ item, isHidden }: NavItemProps) => {
    const [isHovered, setIsHovered] = useState(false);

    const handleClick = (event: React.MouseEvent<HTMLAnchorElement>) => {
        if (item.action !== 'login') return;
        event.preventDefault();
        openLoginModal();
    };

    return (
        <NavLink
            to={item.path}
            aria-label={item.name}
            title={item.name}
            style={({ isActive }: { isActive: boolean }) => ({
                ...styles.iconLink,
                ...(isActive && item.action === 'account' ? styles.navLinkActive : {}),
                ...(isHovered ? styles.navLinkHover : {}),
                ...(isHidden ? { visibility: 'hidden' } : {}),
            })}
            onMouseEnter={() => setIsHovered(true)}
            onMouseLeave={() => setIsHovered(false)}
            onClick={handleClick}
        >
            {item.action === 'login' ? <LoginIcon /> : <AccountIcon />}
        </NavLink>
    );
};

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
