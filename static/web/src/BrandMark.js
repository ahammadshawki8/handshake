import React from 'react';

// The Handshake mark from the brand kit: two linked diamonds, one in the text colour, one in brand orange.
// They cross twice (left over right at the top, right over left at the bottom) so they read as one link.
// `animate` slides the two halves together, used when a deal is agreed.
export default function BrandMark({ size = 32, label = 'Handshake', animate = false, className = '' }) {
  const left = '17,13 28,24 17,35 6,24';
  const right = '31,13 42,24 31,35 20,24';
  return (
    <svg
      className={`brandmark ${animate ? 'brandmark-join' : ''} ${className}`}
      width={size}
      height={size}
      viewBox="0 0 48 48"
      role={label ? 'img' : undefined}
      aria-label={label || undefined}
      aria-hidden={label ? undefined : true}
      fill="none"
      strokeWidth="5.5"
      strokeLinejoin="round"
      strokeLinecap="round"
    >
      <g className="bm-right">
        <polygon points={right} className="bm-orange" />
      </g>
      <g className="bm-left">
        <polygon points={left} className="bm-ink" />
      </g>
      <g className="bm-right">
        <line x1="21.6" y1="25.6" x2="26.4" y2="30.4" className="bm-orange" />
      </g>
    </svg>
  );
}
