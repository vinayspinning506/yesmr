/* ── YESMR Admin – Shared utilities ────────────────────────────── */
const c = window.YESMR_CONFIG;
const configured =
  c.SUPABASE_URL?.startsWith('https://') &&
  c.SUPABASE_ANON_KEY &&
  !c.SUPABASE_ANON_KEY.includes('YOUR_');
const client = configured
  ? supabase.createClient(c.SUPABASE_URL, c.SUPABASE_ANON_KEY)
  : null;

/* helpers */
const $ = s => document.querySelector(s);
const esc = s =>
  String(s ?? '').replace(
    /[&<>"']/g,
    x => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[x])
  );
const wa = (phone, msg) => {
  let n = String(phone || '').replace(/\D/g, '');
  if (n.length === 10) n = '91' + n;
  return `https://wa.me/${n}?text=${encodeURIComponent(msg)}`;
};
const money = v => Number(v).toLocaleString('en-IN');
const statusText = {
  Pending:
    'We have received your booking request. It is currently pending review.',
  'Approved – Awaiting Advance':
    'Your booking request has been approved. Please contact YESMR to arrange the advance payment. Your slot is not confirmed until payment is verified.',
  Confirmed:
    'Your booking is confirmed. We look forward to welcoming you.',
  Completed:
    'Thank you for choosing YESMR. Your session has been marked as completed.',
  'Rejected / Cancelled':
    'We are sorry, but your booking request has been rejected or cancelled. Please contact us if you need assistance.',
};

/* sign-out (available on every page) */
function bindSignOut() {
  const btn = document.getElementById('sign-out');
  if (btn) btn.onclick = async () => { await client?.auth.signOut(); location.href = 'admin.html'; };
}

/* auth gate – used by every sub-page (not the hub itself) */
async function requireAuth() {
  if (!client) { location.href = 'admin.html'; return false; }
  const { data: { user } } = await client.auth.getUser();
  const ok = !!user && user.email?.toLowerCase() === c.ADMIN_EMAIL.toLowerCase();
  if (!ok) { location.href = 'admin.html'; return false; }
  bindSignOut();
  return true;
}
