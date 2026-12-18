import React from 'react';

// Handshake's own mark (Plan.md section 8): two hands meeting, drawn with strokes so it takes the text colour.
export default function HandshakeMark({ size = 48, label = 'Handshake' }) {
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" role="img" aria-label={label} fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M3 18h6v14H3" />
      <path d="M45 18h-6v14h6" />
      <path d="M9 20l7-4.5c1.4-.9 3.1-1 4.6-.4L24 16.5" />
      <path d="M39 20.5l-6.5-4.3c-1.2-.8-2.8-.9-4.1-.3l-8.6 4.4c-1.5.8-1.9 2.7-.8 4 .9 1 2.4 1.2 3.5.4l4.4-3.1 9.8 8.4" />
      <path d="M9 30.5l4.3 3.6c.9.8 2.3.7 3.1-.2.8-.9.7-2.3-.2-3.1" />
      <path d="M15.8 34.8l1.9 1.6c.9.8 2.3.7 3.1-.2.8-.9.7-2.3-.2-3.1" />
      <path d="M20.6 36.8l1.4 1.2c.9.8 2.3.7 3.1-.2.8-.9.7-2.3-.2-3.1" />
      <path d="M25.1 37.6l.9.7c.9.7 2.2.6 3-.2l1.2-1.3c.8-.9.7-2.3-.2-3.1l-2.2-1.9" />
      <path d="M30.3 36.3l.7.5c.9.7 2.2.6 3-.3.8-.9.7-2.2-.1-3l-5.6-4.9" />
      <path d="M34 33.4c.9.6 2.1.5 2.8-.3l2.2-2.6" />
    </svg>
  );
}
