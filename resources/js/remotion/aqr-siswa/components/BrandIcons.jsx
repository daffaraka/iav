import React from 'react';
import { AQR_THEME } from '../aqrSiswaTheme.js';

export function ShieldLockIcon({ size = 28, color = AQR_THEME.bluePrimary }) {
    return (
        <svg width={size} height={size} viewBox="0 0 24 24" fill="none">
            <path
                d="M12 2.75L4.5 5.75V11.5C4.5 16.35 7.7 20.65 12 21.75C16.3 20.65 19.5 16.35 19.5 11.5V5.75L12 2.75Z"
                fill={color}
                fillOpacity="0.14"
                stroke={color}
                strokeWidth="1.9"
                strokeLinejoin="round"
            />
            <rect x="9.25" y="11" width="5.5" height="4.5" rx="1.2" fill={color} />
            <path
                d="M10.25 11V9.6C10.25 8.63 11.03 7.85 12 7.85C12.97 7.85 13.75 8.63 13.75 9.6V11"
                stroke={color}
                strokeWidth="1.8"
                strokeLinecap="round"
            />
        </svg>
    );
}

export function CheckBadgeIcon({ size = 26, color = AQR_THEME.bluePrimary }) {
    return (
        <svg width={size} height={size} viewBox="0 0 24 24" fill="none">
            <circle cx="12" cy="12" r="9.5" fill={color} fillOpacity="0.14" stroke={color} strokeWidth="1.9" />
            <path
                d="M8.5 12.2L10.8 14.5L15.8 9.5"
                stroke={color}
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
            />
        </svg>
    );
}

export function LockClosedIcon({ size = 24, color = AQR_THEME.red }) {
    return (
        <svg width={size} height={size} viewBox="0 0 24 24" fill="none">
            <rect
                x="5"
                y="10.5"
                width="14"
                height="10"
                rx="2.5"
                fill={color}
                fillOpacity="0.14"
                stroke={color}
                strokeWidth="1.9"
            />
            <path
                d="M8.5 10.5V7.8C8.5 5.87 10.07 4.3 12 4.3C13.93 4.3 15.5 5.87 15.5 7.8V10.5"
                stroke={color}
                strokeWidth="1.9"
                strokeLinecap="round"
            />
            <circle cx="12" cy="15.5" r="1.4" fill={color} />
        </svg>
    );
}

export function TicketIcon({ size = 26, color = AQR_THEME.bluePrimary }) {
    return (
        <svg width={size} height={size} viewBox="0 0 24 24" fill="none">
            <path
                d="M4 7.5C4 6.4 4.9 5.5 6 5.5H18C19.1 5.5 20 6.4 20 7.5V10C18.9 10 18 10.9 18 12C18 13.1 18.9 14 20 14V16.5C20 17.6 19.1 18.5 18 18.5H6C4.9 18.5 4 17.6 4 16.5V14C5.1 14 6 13.1 6 12C6 10.9 5.1 10 4 10V7.5Z"
                fill={color}
                fillOpacity="0.14"
                stroke={color}
                strokeWidth="1.9"
                strokeLinejoin="round"
            />
            <path d="M9.5 10H14.5M9.5 14H13" stroke={color} strokeWidth="1.9" strokeLinecap="round" />
        </svg>
    );
}

export function MailNotifIcon({ size = 26, color = AQR_THEME.bluePrimary, dotColor = AQR_THEME.red }) {
    return (
        <svg width={size} height={size} viewBox="0 0 24 24" fill="none">
            <rect
                x="3.5"
                y="6"
                width="17"
                height="12.5"
                rx="2.4"
                fill={color}
                fillOpacity="0.14"
                stroke={color}
                strokeWidth="1.9"
            />
            <path
                d="M4.5 7.5L12 13L19.5 7.5"
                stroke={color}
                strokeWidth="1.9"
                strokeLinecap="round"
                strokeLinejoin="round"
            />
            <circle cx="19.2" cy="6.2" r="2.7" fill={dotColor} stroke="#ffffff" strokeWidth="1.2" />
        </svg>
    );
}

export function CursorPointerIcon({ size = 40 }) {
    return (
        <svg width={size} height={size} viewBox="0 0 32 32" fill="none" style={{ filter: 'drop-shadow(0 8px 14px rgba(30,58,138,0.35))' }}>
            <path
                d="M7 4L25 14.5L16.5 17L13.5 26L7 4Z"
                fill="#1e3a8a"
                stroke="#ffffff"
                strokeWidth="2.2"
                strokeLinejoin="round"
            />
        </svg>
    );
}
