// The article is part of methods.html. Only the mobile navigation needs JavaScript.
document.querySelector('#menu').onclick = e => {
  const open = document.querySelector('#nav').classList.toggle('open');
  e.currentTarget.setAttribute('aria-expanded', String(open));
};

// Old, cached HTML shells contain only a noscript fallback.
if (!document.querySelector('#main > section') && document.querySelector('#main > noscript')) {
  const fresh = new URL(location.href);
  if (!fresh.searchParams.has('edition')) {
    fresh.searchParams.set('edition', 'static');
    location.replace(fresh.href);
  }
  const link = document.createElement('a');
  link.href = 'methods.html?edition=static#explore-prices';
  link.textContent = 'Read the updated Methods page';
  document.querySelector('#main').append(link);
}
