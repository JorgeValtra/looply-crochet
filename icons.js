const paths={
home:'M3 10 12 3l9 7v10a1 1 0 0 1-1 1h-5v-7H9v7H4a1 1 0 0 1-1-1Z',
projects:'M3 19V6a2 2 0 0 1 2-2h5l2 3h7a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2Zm0-9h18',
book:'M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14',
library:'M3 4h3v16H3zM10 4h3v16h-3zM16 5l3-1 4 15-3 1z',
learn:'M2 9l10-5 10 5-10 5ZM6 11v6q6 5 12 0v-6M22 9v7',
heart:'M20.5 5.8a5.6 5.6 0 0 0-8.5.8 5.6 5.6 0 0 0-8.5-.8C.1 9.5 2.8 14.2 12 21c9.2-6.8 11.9-11.5 8.5-15.2Z',
play:'M6 4.7q0-2 1.8-1L20 11q1.7 1 0 2L7.8 20.3Q6 21.4 6 19Z',
next:'M9 5l7 7-7 7',back:'M15 5l-7 7 7 7',down:'m6 9 6 6 6-6',close:'m5 5 14 14M19 5 5 19', plus:'M4 12h16M12 4v16',minus:'M4 12h16',
check:'m4 12 5 5L20 6',counts:'M9 4 5 20M19 4l-4 16M4 9h17M3 15h17',
hook:'M17 7q4 0 3-3c-.5-1.5-2.6-1.7-4 .3L9 12M8.3 11.1l3 2.8L5.2 21q-1.6 1.6-3.2 0-1.1-1.3 0-2.8z',
round:'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Zm-4 0a5 5 0 1 1-10 0 5 5 0 1 1 10 0Zm-5 .1h.1',
level:'M4 20v-5m5 5v-9m5 9V7m5 13V3',
camera:'M5 7h2l2-3h6l2 3h2q3 0 3 3v8q0 2-3 2H5q-3 0-3-2v-8q0-3 3-3Zm11 6a4 4 0 1 1-8 0 4 4 0 0 1 8 0Z',
search:'M17.5 10.2a7.3 7.3 0 1 1-14.6 0 7.3 7.3 0 1 1 14.6 0ZM16 16l5 5',
spark:'M10 3Q9 12 2 13q7 1 8 9 1-8 8-9-7-1-8-10Zm9-2q0 4-4 5 4 .7 4 5 .5-4 4.5-5Q19 5 19 1Z',
undo:'M3 5v7h7M3 12c1-5 5-8 10-7a8 8 0 1 1-6 14',
edit:'m4 15 12-12q1-1 2 0l3 3q1 1 0 2L9 20l-6 1zM14 5l5 5',
volume:'M11 4 6 9H2v6h4l5 5zM15 8q4 4 0 8M18 5q7 7 0 14',
external:'M14 4h6v6m0-6L10 14m8 0v5q0 1-1 1H5q-1 0-1-1V7q0-1 1-1h5',
clock:'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0ZM12 7v5l3 2',
trash:'M3 6h18M9 6V3h6v3M5 6l1 15h12l1-15m-9 4v7m4-7v7',
list:'M8 5h13M8 12h13M8 19h13M3 5h.3M3 12h.3M3 19h.3',
file:'M5 3h10l4 4v14H5zM15 3v5h4M9 12h6M9 16h6',
lock:'M5 10h14v11H5ZM8 10V7a4 4 0 0 1 8 0v3m-4 5v2'
}
const icon=(name,size=20,fill=false)=>`<svg aria-hidden="true" focusable="false" width="${size}" height="${size}" viewBox="0 0 24 24" fill="${fill?'currentColor':'none'}" stroke="currentColor" stroke-width="${name=='level'?2.7:1.85}" stroke-linecap="round" stroke-linejoin="round"><path d="${paths[name]}"/></svg>`
const brand=`<svg aria-hidden="true" width="52" height="47" viewBox="0 0 58 50" fill="none" stroke="#b0355c" stroke-width="2.25" stroke-linecap="round" stroke-linejoin="round"><circle cx="22" cy="25" r="19.5" fill="#f8abc0"/><path d="M3 22Q15 9 31 9M3 28Q19 12 37 13M6 33Q22 17 40 18M14 26q2 9 11 18m-5-22q2 11 11 20M26 20q1 9 10 18M32 19q1 8 8 13M9 31q2 8 7 12M33 41Q46 34 49 40C53 48 38 47 44 39Q51 31 56 36"/><path d="m31 12 9-9q3-2 4 0t-1 4l-8 5" fill="#ffecda"/></svg>`
const love=`<svg aria-hidden="true" width="54" height="45" viewBox="0 0 60 50" fill="none" stroke="#d95879" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 15C-1-1 19 2 23 20 27-2 52 1 41 20c-5 9-17 15-23 22C16 29 5 21 6 12"/><path d="m47 29 6 1m-12 6 4 5"/></svg>`
const pictures=[
`<g transform="rotate(-9 34 34)"><rect x="10" y="14" width="45" height="43" rx="13" fill="#c3aaef"/><rect x="15" y="19" width="35" height="18" rx="5" fill="#fffafc"/><path d="M32.5 19v18M22 25l3-2v10M38 26q1-5 6-2c3 3-3 6-6 8h7"/><circle cx="32.5" cy="47" r="6" fill="#fff2fe"/><path d="M39 14V9h7v5M15 43h4M46 43h4"/></g><path d="m56 7 1 4m-7-1 2 3m7 2 4-1"/>`,
`<g transform="rotate(7 33 32)"><rect x="9" y="21" width="48" height="32" rx="8" fill="#9bcab6"/><path d="m21 21 4-8h15l4 8" fill="#acd8c7"/><circle cx="33" cy="37" r="12" fill="#f7fffb"/><circle cx="33" cy="37" r="7.5" fill="#7ab5a2"/><path d="M29 36q1-4 5-3" stroke="white" stroke-width="3"/><path d="M15 27h4"/></g><path d="M52 3q0 8-7 9 7 1 7 8 1-7 7-8-6-1-7-9Z" fill="#fff9b3"/>`,
`<circle cx="16" cy="19" r="10" fill="#f1b06b"/><circle cx="50" cy="19" r="10" fill="#f1b06b"/><path d="M12 31c2-24 39-24 42 0 10 27-50 27-42 0Z" fill="#ffd79d"/><ellipse cx="33" cy="38" rx="11" ry="8" fill="#fff8ec"/><path d="M23 30v2m20-2v2" stroke-width="4"/><path d="m31 36 2 2 2-2Z" fill="#6f433e"/><path d="M33 38v2m-4 0q2 3 4 0 2 3 4 0"/><path d="M17 37h3m26 0h3" stroke="#e38481" stroke-width="3"/><path d="M33 52c-8-11-17 0 0 9 16-9 8-20 0-9Z" fill="#f88c9d"/>`
]
const art=i=>`<svg aria-hidden="true" viewBox="0 0 66 66" width="56" height="56" fill="none" stroke="${['#6c4d95','#276856','#89532d'][i]}" stroke-width="2.25" stroke-linejoin="round" stroke-linecap="round">${pictures[i]}</svg>`
const doodles=`<svg class="doodles" aria-hidden="true" viewBox="0 0 610 320" preserveAspectRatio="none" fill="none" stroke-linecap="round"><path d="M1 228c77-4 130-113 63-89-43 15-4 100 108 39" stroke="#be5b77" stroke-width="2.5" stroke-dasharray="6 8"/><g stroke="white" stroke-width="4"><path d="M153 98l-13-4m20-10-13-13m26 4-5-16M472 84l14-13m-2 26 15-4"/><path d="M459 235q0 17-16 19 16 2 16 19 2-17 16-19-14-2-16-19Z" fill="white" stroke-width="1.5"/></g></svg>`
