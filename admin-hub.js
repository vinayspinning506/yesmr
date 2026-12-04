/* ── YESMR Admin – Hub dashboard logic ─────────────────────────── */

/* auth panel (login form on the hub page) */
if (!client) {
  const m = document.getElementById('auth-message');
  if (m) m.textContent =
    'Setup required: add your Supabase URL and anon/publishable key in config.js, then run supabase-setup.sql.';
}

document.getElementById('send-link').onclick = async () => {
  if (!client) return;
  const email = document.getElementById('email').value.trim().toLowerCase();
  if (email !== c.ADMIN_EMAIL.toLowerCase()) {
    document.getElementById('auth-message').textContent =
      'Only the configured owner email can sign in.';
    return;
  }
  const { error } = await client.auth.signInWithOtp({
    email,
    options: { emailRedirectTo: location.origin + '/admin.html' },
  });
  document.getElementById('auth-message').textContent = error
    ? error.message
    : 'Secure sign-in link sent. Open it on this device.';
};

bindSignOut();

/* counter loaders */
async function loadCounters() {
  const counts = { bookings: 0, applications: 0, therapists: 0, services: 0 };
  const [b, a, t, s] = await Promise.all([
    client.from('bookings').select('id', { count: 'exact', head: true }),
    client.from('masseur_applications').select('id', { count: 'exact', head: true }),
    client.from('therapists').select('id', { count: 'exact', head: true }).eq('active', true),
    client.from('services').select('id', { count: 'exact', head: true }).eq('active', true),
  ]);
  counts.bookings = b.count ?? 0;
  counts.applications = a.count ?? 0;
  counts.therapists = t.count ?? 0;
  counts.services = s.count ?? 0;

  document.getElementById('cnt-bookings').textContent = counts.bookings;
  document.getElementById('cnt-applications').textContent = counts.applications;
  document.getElementById('cnt-therapists').textContent = counts.therapists;
  document.getElementById('cnt-services').textContent = counts.services;
}

/* auth state */
async function refresh() {
  if (!client) return;
  const { data: { user } } = await client.auth.getUser();
  const ok = !!user && user.email?.toLowerCase() === c.ADMIN_EMAIL.toLowerCase();
  document.getElementById('auth-panel').hidden = ok;
  document.getElementById('dashboard').hidden = !ok;
  if (ok) loadCounters();
}

if (client) {
  client.auth.onAuthStateChange(() => refresh());
  refresh();
}
