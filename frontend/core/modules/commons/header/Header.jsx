import { MdClose, MdMenu, MdShield } from 'react-icons/md'

export default function AppHeader({ nav, page, user, mobileMenuOpen, onMenuToggle }) {
  return <header className="topbar"><div className="breadcrumbs">SPPPAPD <b>/</b> {nav.find((item) => item.id === page)?.label}</div><div className="topbar-right"><span className="secure-label"><MdShield aria-hidden="true" /> Koneksi aman</span><span className="top-avatar">{(user.nama || 'U')[0]}</span><button className="mobile-menu-toggle" type="button" aria-label={mobileMenuOpen ? 'Tutup navigasi' : 'Buka navigasi'} aria-expanded={mobileMenuOpen} aria-controls="primary-sidebar" onClick={onMenuToggle}>{mobileMenuOpen ? <MdClose aria-hidden="true" /> : <MdMenu aria-hidden="true" />}</button></div></header>
}
