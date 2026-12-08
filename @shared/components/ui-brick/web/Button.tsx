import React, { forwardRef, useState, ButtonHTMLAttributes, ReactNode } from 'react';
import vars from '../variables'

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
    children?: ReactNode;
    noHover?: boolean;
}

const Button = forwardRef<HTMLButtonElement, ButtonProps>(({ children, style, noHover, ...props }, ref) => {
    const [isHovered, setIsHovered] = useState(false);

    return (
        <button 
            ref={ref} 
            style={{ 
                ...styles.button, 
                fontFamily: vars.font,
                ...(isHovered && !noHover ? styles.buttonHover : {}), // noHover가 아닐 때만 hover 스타일 추가
                ...style 
            }}
            onMouseEnter={() => setIsHovered(true)}
            onMouseLeave={() => setIsHovered(false)}
            {...props}
        >
            {children}
        </button>
    );
});

const styles: { [key: string]: React.CSSProperties } = {
    button: {
        fontFamily: vars.font,
        fontSize: '15px',
        color: 'var(--panel-text)',
        border: '1px solid color-mix(in srgb, var(--panel-text) 18%, transparent)',
        borderRadius: '10px', // Box.jsx와 일치
        padding: '8px 16px',
        margin: 0,
        backgroundColor: 'color-mix(in srgb, var(--panel-surface) 72%, transparent)',
        backdropFilter: 'blur(12px)',
        WebkitBackdropFilter: 'blur(12px)',
        boxShadow: '0 4px 12px rgba(0, 0, 0, 0.12)',
        cursor: 'pointer',
    },
    buttonHover: {
        backgroundColor: 'color-mix(in srgb, var(--panel-surface) 90%, transparent)',
        boxShadow: '0 6px 14px rgba(0, 0, 0, 0.18)',
        transition: 'background-color 0.2s ease, box-shadow 0.2s ease',
    }
};

Button.displayName = 'Button';
export default Button;
