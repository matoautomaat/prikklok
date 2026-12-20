const art={
 arcade:'<path d="M7 6h10q3 0 4 5l1 6q0 4-4 2l-3-3H9l-3 3q-4 2-4-2l1-6q1-5 4-5Z"/><path d="M6 11h4m-2-2v4m7-1h.1M18 10h.1"/>',
 play:'<path fill="currentColor" d="M5 4q0-2 2-1l14 8q2 1 0 2L7 21q-2 1-2-1Z"/>',
 book:'<path d="M12 6Q7 3 2 5v15q5-2 10 1 5-3 10-1V5q-5-2-10 1v15M5 9h4m-4 4h3m8-3h3m-3 4h3"/>',
 cup:'<path d="M6 3h12v5a6 6 0 0 1-12 0ZM6 5H2q0 7 5 6m11-6h4q0 7-5 6m-5 4v5m-5 1h10"/>',
 mute:'<path d="M12 3 6 9H2v6h4l6 6zM17 10l5 5m0-5-5 5"/>',
 sound:'<path d="M11 3 5 9H2v6h3l6 6zM15 8q4 4 0 8m3-11q7 7 0 14"/>',
 expand:'<path d="M3 9V3h6m6 0h6v6M3 15v6h6m6 0h6v-6"/>',
 back:'<path d="M20 12H4l7-7m-7 7 7 7"/>',
 pause:'<path stroke-width="4" d="M8 5v14m8-14v14"/>',
 world:'<circle cx="12" cy="12" r="10"/><ellipse cx="12" cy="12" rx="4" ry="10"/><path d="M2 12h20"/>',
 clock:'<circle cx="12" cy="13" r="9"/><path d="M12 8v5l3 2M10 1h4"/>',
 bin:'<path d="M3 5h18M9 5V2h6v3M5 5l2 16h10l2-16M10 9v8m4-8v8"/>'
};
export const icon=k=>'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+art[k]+'</svg>';
