import { readFile } from 'node:fs/promises';
import { DEMO_API_CATALOG, createDemoSandboxState, executeDemoApi } from './demoApiSandbox.js';

const listings = [
    { slug: 'garden-studio', title: 'Garden studio', area: 'Maadi, Cairo', rooms: 1, rent: 'EGP 6,500', description: 'Furnished studio with a desk and a shared garden, a short walk from the metro.' },
    { slug: 'shared-flat', title: 'Room in a shared flat', area: 'Dokki, Giza', rooms: 3, rent: 'EGP 4,200', description: 'Private room in a three-bedroom flat with a shared kitchen and living room.' },
];

const styles = [
    '*{box-sizing:border-box}',
    'body{margin:0;background:#f4f7f5;color:#18332a;font:1rem/1.6 system-ui,sans-serif}',
    'main{max-width:48rem;margin:auto;padding:2.5rem 1.25rem 4rem}',
    'main.wide{max-width:76rem}',
    'header{display:flex;align-items:center;justify-content:space-between;gap:1rem;margin-bottom:2.5rem}',
    'header nav{display:flex;gap:1rem;flex-wrap:wrap}',
    'a{color:#15563e;text-underline-offset:.2em}',
    'a:focus-visible,button:focus-visible,input:focus-visible,select:focus-visible,textarea:focus-visible{outline:3px solid #9e5414;outline-offset:3px}',
    'h1{font-size:clamp(2rem,5vw,3.25rem);line-height:1.12;letter-spacing:-.025em;margin:.3rem 0 1rem}',
    'h2{line-height:1.2}',
    'p{max-width:70ch}',
    '.button,button{font:inherit}',
    '.button{display:inline-block;padding:.65rem 1.1rem;background:#15563e;color:white;border:0;border-radius:.5rem;text-decoration:none;font-weight:650}',
    '.button.secondary{background:#e4ece7;color:#18332a}',
    'article,.panel{padding:1.1rem 1.3rem;margin:1rem 0;background:white;border:1px solid #c7d8cf;border-radius:.8rem}',
    '.hero{padding:1rem 0 2rem}',
    '.hero-actions{display:flex;gap:.75rem;flex-wrap:wrap;margin-top:1.4rem}',
    '.notice{padding:.8rem 1rem;border:1px solid #aec9bb;border-radius:.7rem;background:#eaf2ed;color:#244a39}',
    '.workflow-guide{margin:1rem 0}',
    '.walkthrough{margin:.65rem 0}',
    '.walkthrough summary{font-weight:700;cursor:pointer}',
    '.walkthrough[open] summary{margin-bottom:.65rem}',
    '.walkthrough ol{padding-left:1.3rem}',
    '.walkthrough li{margin:.45rem 0}',
    '.flow-action{padding:0;border:0;background:transparent;color:#15563e;font-weight:650;text-decoration:underline;cursor:pointer}',
    '.playground-grid{display:grid;grid-template-columns:minmax(17rem,24rem) minmax(0,1fr);gap:1rem;align-items:start}',
    '.endpoint-list{max-height:70vh;overflow:auto;padding-right:.25rem}',
    '.endpoint-group{margin:.9rem 0}',
    '.endpoint-group h3{font-size:.82rem;text-transform:uppercase;letter-spacing:.06em;color:#526b5f;margin:.9rem .4rem .4rem}',
    '.endpoint{display:grid;grid-template-columns:3.7rem minmax(0,1fr);gap:.55rem;width:100%;padding:.55rem .6rem;text-align:left;border:0;border-radius:.45rem;background:transparent;color:#18332a;cursor:pointer}',
    '.endpoint:hover,.endpoint[aria-pressed=true]{background:#eaf2ed}',
    '.method{font:700 .7rem/1.5 ui-monospace,monospace;color:#15563e}',
    '.path{font:500 .76rem/1.45 ui-monospace,monospace;overflow-wrap:anywhere}',
    '.field{display:block;margin:.85rem 0}',
    '.field span{display:block;font-size:.9rem;font-weight:650;margin-bottom:.35rem}',
    'input,textarea{width:100%;padding:.7rem .8rem;border:1px solid #9bb5a7;border-radius:.45rem;background:white;color:#18332a}',
    'textarea,pre{font: .82rem/1.55 ui-monospace,SFMono-Regular,Consolas,monospace}',
    'textarea{min-height:15rem;resize:vertical}',
    '.request-line{display:flex;align-items:flex-start;gap:.75rem;flex-wrap:wrap;margin:.6rem 0 1rem}',
    '.access{display:inline-block;padding:.2rem .55rem;border-radius:2rem;background:#e4ece7;color:#244a39;font-size:.8rem}',
    '.actions{display:flex;gap:.6rem;flex-wrap:wrap;margin:1rem 0}',
    '.status{font-weight:700;color:#15563e}',
    'pre{min-height:10rem;max-height:32rem;overflow:auto;padding:1rem;background:#142a22;color:#eaf2ed;border-radius:.6rem;white-space:pre-wrap;overflow-wrap:anywhere}',
    '.muted{color:#496357}',
    '[hidden]{display:none!important}',
    '@media(max-width:760px){main.wide{padding:1.25rem .9rem 3rem}.playground-grid{grid-template-columns:1fr}.endpoint-list{max-height:42vh}header{align-items:flex-start}}',
].join('');

function escapeHtml(value) {
    return String(value).replace(/[&<>"']/g, character => ({
        '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
    })[character]);
}

function page(title, content, width = '') {
    return '<!doctype html><html lang="en"><head><meta charset="utf-8">' +
        '<meta name="viewport" content="width=device-width, initial-scale=1"><title>' + escapeHtml(title) + ' | Campus Connect</title>' +
        '<style>' + styles + '</style></head><body><main class="' + width + '">' +
        '<header><a href="/demo">Campus Connect</a><nav aria-label="Demo navigation">' +
        '<a href="/demo/listings">Listings</a><a href="/demo/api">API sandbox</a></nav></header>' +
        content + '</main></body></html>';
}

function selectOperationButton(operationId, label) {
    return '<button class="flow-action" type="button" data-select-operation="' + escapeHtml(operationId) + '">' + escapeHtml(label) + '</button>';
}

function workflowDetails(title, steps, isOpen = false) {
    return '<details class="walkthrough"' + (isOpen ? ' open' : '') + '><summary>' + escapeHtml(title) + '</summary><ol>' +
        steps.map(step => '<li>' + step + '</li>').join('') + '</ol></details>';
}

function apiWalkthrough() {
    const renterSteps = [
        'Load ' + selectOperationButton('auth.login', 'POST /auth/login') + ' and run it to switch to the renter demo account.',
        'Load ' + selectOperationButton('apartments.list', 'GET /api/apartments/getApartments') + ' to browse the seeded homes.',
        'Load ' + selectOperationButton('apartments.add', 'POST /api/apartments/addApartment') + ' and run it to add a fictional listing.',
        'Load ' + selectOperationButton('images.upload', 'POST /image/upload') + ' and run it. To attach the placeholder to your new listing, replace apartment_id with its returned ID.',
        'Press Reset sandbox to restore fictional seed data. Nothing is saved to production.',
    ];
    const studentSteps = [
        'Load ' + selectOperationButton('auth.login', 'POST /auth/login') + ', change the email to student@demo.local, and run it.',
        'Load ' + selectOperationButton('saved.toggle', 'POST /saved/toggle/:apartmentId') + ' to save demo-apartment-1, then try ' + selectOperationButton('saved.list', 'GET /saved/all') + '.',
        'Load ' + selectOperationButton('messages.send', 'POST /message/send') + ' to send a fictional message to renter@demo.local.',
    ];
    const accountSteps = [
        'Run ' + selectOperationButton('auth.register', 'POST /auth/register') + ', copy activationCode from the response, then paste it into ' + selectOperationButton('auth.confirm', 'GET /auth/confirmEmail/:activationCode') + '.',
        'For password recovery, run ' + selectOperationButton('auth.forgot', 'PATCH /auth/forgetCode') + ' first, then use the returned demoCode in ' + selectOperationButton('auth.reset', 'PATCH /auth/resetPassword') + '.',
        'Activation and recovery codes are shown in the simulated response; no email is sent.',
    ];
    return '<section class="panel workflow-guide" aria-label="Guided API examples"><h2>Try an example flow</h2>' +
        workflowDetails('1. Browse and add a renter listing', renterSteps, true) +
        workflowDetails('2. Save a home and send a message as a student', studentSteps) +
        workflowDetails('3. Register, activate, or reset a demo account', accountSteps) + '</section>';
}

function apiPlaygroundPage() {
    const catalogJson = JSON.stringify(DEMO_API_CATALOG).replaceAll('<', '\\u003c');
    const content = '<section class="hero"><h1>API sandbox</h1>' +
        '<p>Explore all 22 Campus Connect API operations with fictional accounts, listings, saved homes, images, and messages.</p>' +
        '<p class="notice">Isolated simulation: changes stay in this browser session. No production database, real email, or Cloudinary upload is used.</p></section>' +
        '<p class="notice">Demo sign-in: student@demo.local or renter@demo.local · password DemoOnly123!. Run <code>POST /auth/login</code> to switch accounts. These credentials work only in this simulator.</p>' +
        '<p class="muted">Run registration before email confirmation, and request a reset code before password reset. Listing and image changes need the renter demo account.</p>' +
        apiWalkthrough() +
        '<div class="playground-grid"><aside class="panel" aria-label="API operations">' +
        '<label class="field"><span>Find an endpoint</span><input id="endpoint-search" type="search" placeholder="Filter by path or feature"></label>' +
        '<div id="endpoint-list" class="endpoint-list"></div></aside>' +
        '<section class="panel" id="request-playground" aria-label="Request playground"><h2 id="operation-title">Choose an API operation</h2>' +
        '<p id="operation-description" class="muted"></p><div class="request-line"><span id="operation-method" class="method"></span>' +
        '<code id="operation-path" class="path"></code><span id="operation-access" class="access"></span></div>' +
        '<label class="field"><span>Example request data (JSON)</span><textarea id="request-input" spellcheck="false" aria-label="Example request data"></textarea></label>' +
        '<div class="actions"><button id="run-operation" class="button" type="button">Run simulation</button>' +
        '<button id="reset-sandbox" class="button secondary" type="button">Reset sandbox</button></div>' +
        '<p id="session-label" class="muted" aria-live="polite"></p><p id="result-status" class="status" aria-live="polite">Ready</p>' +
        '<pre id="result-output" aria-label="Simulated API response">Select an endpoint, then run its simulation.</pre>' +
        '<p class="muted">The renter demo account can create and edit fictional listings. The student account can browse, save, and message. Neither account has admin access.</p>' +
        '</section></div><script type="application/json" id="demo-api-catalog">' + catalogJson + '</script>' +
        '<script src="/demo/api/playground.js" defer></script>';
    return page('API sandbox', content, 'wide');
}

export function mountPortfolioDemo(app) {
    app.get('/demo', (_req, res) => res.send(page('Try the demo',
        '<section class="hero"><h1>Find student housing</h1>' +
        '<p>Explore fictional housing listings, then try the full set of API operations in an isolated sandbox.</p>' +
        '<div class="hero-actions"><a class="button" href="/demo/listings">Browse listings</a>' +
        '<a class="button secondary" href="/demo/api">Explore all APIs</a></div></section>' +
        '<p class="notice">The API sandbox uses fictional data. It does not change production records or send email or image files to external services.</p>')));
    app.get('/demo/listings', (_req, res) => res.send(page('Demo listings',
        '<h1>Demo listings</h1><p>Fictional sample listings · monthly rent</p>' +
        listings.map(listing => '<article><h2><a href="/demo/listings/' + encodeURIComponent(listing.slug) + '">' + escapeHtml(listing.title) + '</a></h2>' +
            '<p>' + escapeHtml(listing.area) + ' · ' + escapeHtml(listing.rent) + ' / month</p></article>').join(''))));
    app.get('/demo/listings/:slug', (req, res) => {
        const listing = listings.find(item => item.slug === req.params.slug);
        if (!listing) return res.status(404).send(page('Listing unavailable', '<h1>Listing unavailable</h1><a href="/demo/listings">Back to demo listings</a>'));
        return res.send(page(listing.title,
            '<h1>' + escapeHtml(listing.title) + '</h1><p>' + escapeHtml(listing.area) + '</p>' +
            '<article><p>' + escapeHtml(listing.description) + '</p><p>' + listing.rooms + ' bedroom(s) · ' + escapeHtml(listing.rent) + ' / month</p></article>' +
            '<p>Fictional listing for the portfolio demo.</p><a href="/demo/listings">Back to demo listings</a>'));
    });
    app.get('/demo/api', (_req, res) => res.send(apiPlaygroundPage()));
    app.get('/demo/api/catalog', (_req, res) => res.set('Cache-Control', 'no-store').json({ operations: DEMO_API_CATALOG }));
    app.get('/demo/api/playground.js', async (_req, res, next) => {
        try {
            const script = await readFile(new URL('./demoApiPlaygroundClient.js', import.meta.url), 'utf8');
            return res.type('application/javascript').set('Cache-Control', 'no-store').send(script);
        } catch (error) {
            return next(error);
        }
    });
    app.get('/demo/assets/sample-listing.svg', (_req, res) => {
        res.type('image/svg+xml').set('Cache-Control', 'public, max-age=3600').send(
            '<svg xmlns="http://www.w3.org/2000/svg" width="640" height="420" viewBox="0 0 640 420">' +
            '<rect width="640" height="420" fill="#e4ece7"/><path d="M0 310 175 140l120 116 90-88 255 221H0Z" fill="#aac6b7"/>' +
            '<circle cx="500" cy="93" r="36" fill="#e3b46c"/><text x="320" y="374" fill="#18332a" font-family="sans-serif" font-size="22" text-anchor="middle">Campus Connect demo image</text></svg>'
        );
    });
    app.post('/demo/api/reset', (req, res) => {
        res.set('Cache-Control', 'no-store').json({ state: createDemoSandboxState() });
    });
    app.post('/demo/api/execute', (req, res) => {
        const outcome = executeDemoApi(req.body?.operationId, req.body?.input, req.body?.state);
        res.set('Cache-Control', 'no-store').json(outcome);
    });
    app.use('/demo', (_req, res) => res.status(404).send(page('Page unavailable', '<h1>Page unavailable</h1><a href="/demo">Back to the demo</a>')));
}
