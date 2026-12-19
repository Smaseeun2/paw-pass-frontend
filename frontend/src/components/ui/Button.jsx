import React from 'react';

export default function Button({ children, variant = 'primary', onClick, style = {}, type = 'button', disabled = false }) {
  let baseStyle = {
    padding: '10px 18px',
    minHeight: '44px',
    borderRadius: '12px',
    cursor: disabled ? 'not-allowed' : 'pointer',
    fontWeight: 700,
    fontSize: '14px',
    border: 'none',
    transition: 'box-shadow 0.2s ease, background-color 0.2s ease',
    opacity: disabled ? 0.6 : 1,
    ...style
  };

  if (variant === 'primary') {
    baseStyle = { ...baseStyle, backgroundColor: '#5F50A9', color: '#fff' };
  } else if (variant === 'outline') {
    baseStyle = { ...baseStyle, backgroundColor: '#fff', color: '#5F50A9', border: '1.5px solid #E3DAF1' };
  } else if (variant === 'danger') {
    baseStyle = { ...baseStyle, backgroundColor: '#FDE3E3', color: '#A32222' };
  } else if (variant === 'ghost') {
    baseStyle = { ...baseStyle, backgroundColor: 'transparent', color: '#4A4560' };
  }

  return (
    <button type={type} onClick={onClick} style={baseStyle} disabled={disabled}>
      {children}
    </button>
  );
}
