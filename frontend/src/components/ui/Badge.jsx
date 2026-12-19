import React from 'react';

export default function Badge({ children, status = 'default', style = {} }) {
  let baseStyle = {
    fontSize: '12px',
    padding: '5px 10px',
    borderRadius: '999px',
    fontWeight: 800,
    display: 'inline-block',
    ...style
  };

  if (status === '가능' || status === 'success') {
    baseStyle = { ...baseStyle, backgroundColor: '#DDF5E8', color: '#17653F' };
  } else if (status === '조건부' || status === 'warning') {
    baseStyle = { ...baseStyle, backgroundColor: '#FFF1C9', color: '#7A4E00' };
  } else if (status === '불가' || status === 'danger') {
    baseStyle = { ...baseStyle, backgroundColor: '#FDE3E3', color: '#A32222' };
  } else {
    baseStyle = { ...baseStyle, backgroundColor: '#F3EEFA', color: '#4A3F8C' };
  }

  return (
    <span style={baseStyle}>
      {children}
    </span>
  );
}
