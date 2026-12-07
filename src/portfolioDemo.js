const listings = [
    { slug: 'garden-studio', title: 'Garden studio', area: 'Maadi, Cairo', rooms: 1, rent: 'EGP 6,500', description: 'Furnished studio with a desk and a shared garden, a short walk from the metro.' },
    { slug: 'shared-flat', title: 'Room in a shared flat', area: 'Dokki, Giza', rooms: 3, rent: 'EGP 4,200', description: 'Private room in a three-bedroom flat with a shared kitchen and living room.' },
];

function page(title, content) {
    return `<!doctype html><html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1"><title>${title} | Campus Connect</title>
<style>
body{margin:0;background:#f4f7f5;color:#18332a;font:1rem/1.6 system-ui,sans-serif}
main{max-width:48rem;margin:auto;padding:3rem 1.25rem}h1{font-size:clamp(2rem,7vw,3.25rem);line-height:1.12}
a{color:#15563e}a:focus-visible{outline:3px solid #9e5414;outline-offset:4px}
.button{display:inline-block;padding:.65rem 1.1rem;background:#15563e;color:white;border-radius:.5rem}
article{padding:1rem 1.4rem;margin:1rem 0;background:white;border:1px solid #c7d8cf;border-radius:.75rem}
</style></head><body><main><header><a href="/demo">Campus Connect</a></header>${content}</main></body></html>`;
}

export function mountPortfolioDemo(app) {
    app.get('/demo', (_req, res) => res.send(page('Try the demo', `
<h1>Find student housing</h1>
<p>Browse fictional listings in a read-only demo. No account or sign-in is required.</p>
<a class="button" href="/demo/listings">Try Demo</a>`)));
    app.get('/demo/listings', (_req, res) => res.send(page('Demo listings', `
<h1>Demo listings</h1><p>Sample listings · monthly rent</p>
${listings.map(listing => `<article><h2><a href="/demo/listings/${listing.slug}">${listing.title}</a></h2>
<p>${listing.area} · ${listing.rent} / month</p></article>`).join('')}`)));
    app.get('/demo/listings/:slug', (req, res) => {
        const listing = listings.find(item => item.slug === req.params.slug);
        if (!listing) return res.status(404).send(page('Listing unavailable', '<h1>Listing unavailable</h1><a href="/demo/listings">Back to demo listings</a>'));
        return res.send(page(listing.title, `<h1>${listing.title}</h1><p>${listing.area}</p>
<article><p>${listing.description}</p><p>${listing.rooms} bedroom(s) · ${listing.rent} / month</p></article>
<p>Fictional listing for the portfolio demo.</p><a href="/demo/listings">Back to demo listings</a>`));
    });
    app.use('/demo', (_req, res) => res.status(404).send(page('Page unavailable', '<h1>Page unavailable</h1><a href="/demo">Back to the demo</a>')));
}
