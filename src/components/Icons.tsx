interface P {
  className?: string;
}

const base = (props: P) => ({
  className: props.className ?? "h-4 w-4",
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.6,
  strokeLinecap: "square" as const,
  strokeLinejoin: "miter" as const,
});

export const IcLogo = (p: P) => (
  <svg {...base(p)}>
    <path d="M12 2.5l8.2 4.75v9.5L12 21.5l-8.2-4.75v-9.5L12 2.5z" />
    <circle cx="12" cy="12" r="2.6" fill="currentColor" stroke="none" />
    <path d="M12 6.2v3.2M12 14.6v3.2M7 9.1l2.8 1.6M14.2 13.3L17 14.9M17 9.1l-2.8 1.6M9.8 13.3L7 14.9" strokeWidth="1.1" opacity="0.75" />
  </svg>
);

export const IcSend = (p: P) => (
  <svg {...base(p)}>
    <path d="M3.5 11.2L20.5 4l-4.6 16.5-4.4-6.6-8-2.7z" />
    <path d="M11.5 13.9L20.5 4" />
  </svg>
);

export const IcStop = (p: P) => (
  <svg {...base(p)}>
    <rect x="6.5" y="6.5" width="11" height="11" fill="currentColor" stroke="none" />
  </svg>
);

export const IcPlus = (p: P) => (
  <svg {...base(p)}>
    <path d="M12 4.5v15M4.5 12h15" />
  </svg>
);

export const IcTrash = (p: P) => (
  <svg {...base(p)}>
    <path d="M4.5 6.5h15M9.5 6V4h5v2M6.5 6.5l1 13h9l1-13M10 10.5v5.5M14 10.5v5.5" />
  </svg>
);

export const IcCube = (p: P) => (
  <svg {...base(p)}>
    <path d="M12 3l8 4.5v9L12 21l-8-4.5v-9L12 3z" />
    <path d="M4 7.5l8 4.5 8-4.5M12 12v9" />
  </svg>
);

export const IcSliders = (p: P) => (
  <svg {...base(p)}>
    <path d="M4 7h10M18 7h2M4 12h4M12 12h8M4 17h13M20.5 17h-.5" />
    <circle cx="16" cy="7" r="1.9" />
    <circle cx="10" cy="12" r="1.9" />
    <circle cx="19" cy="17" r="1.9" />
  </svg>
);

export const IcLink = (p: P) => (
  <svg {...base(p)}>
    <path d="M9.5 14.5l5-5" />
    <path d="M11 6.5l1.8-1.8a3.9 3.9 0 015.5 5.5L16.5 12" />
    <path d="M13 17.5l-1.8 1.8a3.9 3.9 0 01-5.5-5.5L7.5 12" />
  </svg>
);

export const IcChip = (p: P) => (
  <svg {...base(p)}>
    <rect x="6.5" y="6.5" width="11" height="11" />
    <rect x="10" y="10" width="4" height="4" fill="currentColor" stroke="none" />
    <path d="M9 6.5V3M15 6.5V3M9 21v-3.5M15 21v-3.5M6.5 9H3M6.5 15H3M21 9h-3.5M21 15h-3.5" strokeWidth="1.3" />
  </svg>
);

export const IcCopy = (p: P) => (
  <svg {...base(p)}>
    <rect x="8.5" y="8.5" width="11" height="11" />
    <path d="M5.5 15.5h-1v-11h11v1" />
  </svg>
);

export const IcCheck = (p: P) => (
  <svg {...base(p)}>
    <path d="M4.5 12.5l5 5L19.5 6.5" />
  </svg>
);

export const IcX = (p: P) => (
  <svg {...base(p)}>
    <path d="M5.5 5.5l13 13M18.5 5.5l-13 13" />
  </svg>
);

export const IcRefresh = (p: P) => (
  <svg {...base(p)}>
    <path d="M19.5 12a7.5 7.5 0 11-2.2-5.3" />
    <path d="M19.8 3.5v4h-4" />
  </svg>
);

export const IcDownload = (p: P) => (
  <svg {...base(p)}>
    <path d="M12 3.5v11M7.5 10l4.5 4.5L16.5 10" />
    <path d="M4.5 16.5v4h15v-4" />
  </svg>
);

export const IcTerminal = (p: P) => (
  <svg {...base(p)}>
    <rect x="3" y="4.5" width="18" height="15" />
    <path d="M7 9.5l3.5 3L7 15.5M12.5 15.5H17" />
  </svg>
);

export const IcBook = (p: P) => (
  <svg {...base(p)}>
    <path d="M4.5 4.5h9a3 3 0 013 3v12h-9a3 3 0 01-3-3v-12z" />
    <path d="M16.5 8.5h3v11h-3M4.5 16.5h12" />
  </svg>
);

export const IcBolt = (p: P) => (
  <svg {...base(p)}>
    <path d="M13 2.5L4.5 13.5H11l-1 8L19 10h-6.5l.5-7.5z" />
  </svg>
);

export const IcChevD = (p: P) => (
  <svg {...base(p)}>
    <path d="M5 9l7 7 7-7" />
  </svg>
);

export const IcUser = (p: P) => (
  <svg {...base(p)}>
    <circle cx="12" cy="8" r="3.6" />
    <path d="M4.5 20.5c1.2-3.6 4-5.4 7.5-5.4s6.3 1.8 7.5 5.4" />
  </svg>
);

export const IcLayers = (p: P) => (
  <svg {...base(p)}>
    <path d="M12 3.5l8.5 4.75L12 13 3.5 8.25 12 3.5z" />
    <path d="M3.5 12.5L12 17.25l8.5-4.75M3.5 16.5L12 21.25l8.5-4.75" opacity="0.65" />
  </svg>
);

export const IcWifi = (p: P) => (
  <svg {...base(p)}>
    <path d="M3 9.5a13.5 13.5 0 0118 0M6.2 13a9 9 0 0111.6 0M9.4 16.4a4.6 4.6 0 015.2 0" />
    <circle cx="12" cy="19.5" r="1.2" fill="currentColor" stroke="none" />
  </svg>
);

export const IcPower = (p: P) => (
  <svg {...base(p)}>
    <path d="M12 3.5v8" />
    <path d="M7 6.5a7.5 7.5 0 1010 0" />
  </svg>
);
