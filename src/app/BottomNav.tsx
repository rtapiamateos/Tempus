import { NavLink } from "react-router-dom";
import { useI18n } from "@/i18n";
import { useChat } from "@/features/chat/chatStore";
import { Icon } from "@/components/icons";
import { asset } from "@/lib/format";
import "./BottomNav.css";

export function BottomNav() {
  const { t } = useI18n();
  const openChat = useChat((s) => s.setOpen);
  return (
    <nav className="bnav" aria-label="Principal">
      <NavLink to="/" end className="bnav__item">
        <Icon name="home" /> <span>{t.nav.home}</span>
      </NavLink>
      <NavLink to="/map" className="bnav__item">
        <Icon name="map" /> <span>{t.nav.map}</span>
      </NavLink>
      <button type="button" className="bnav__item bnav__nivi" onClick={() => openChat(true)} aria-label={t.chat.open}>
        <img src={asset("img/nivi/avatar.webp")} alt="" width={30} height={30} />
        <span>{t.nav.chat}</span>
      </button>
      <NavLink to="/settings" className="bnav__item">
        <Icon name="settings" /> <span>{t.nav.settings}</span>
      </NavLink>
    </nav>
  );
}
