import { Link, useSearchParams } from "react-router-dom";
import {
  LayoutDashboard,
  Users,
  CreditCard,
  BarChart3,
  MessageSquare,
  BookOpen,
  TicketPercent,
} from "lucide-react";
import DashboardPanel from "./admin/DashboardPanel";
import UsersPanel from "./admin/UsersPanel";
import PaymentsPanel from "./admin/PaymentsPanel";
import ReadingPanel from "./admin/ReadingPanel";
import ReviewsPanel from "./admin/ReviewsPanel";
import CouponsPanel from "./admin/CouponsPanel";

const TABS = [
  { key: "stats", label: "Самбар", icon: LayoutDashboard },
  { key: "users", label: "Хэрэглэгчид", icon: Users },
  { key: "payments", label: "Төлбөр", icon: CreditCard },
  { key: "reading", label: "Уншилт", icon: BarChart3 },
  { key: "reviews", label: "Сэтгэгдэл", icon: MessageSquare },
  { key: "coupons", label: "Промо код", icon: TicketPercent },
];

export default function AdminHome() {
  const [params, setParams] = useSearchParams();
  const current = TABS.some((tab) => tab.key === params.get("tab"))
    ? params.get("tab")
    : "stats";

  const openTab = (key) => {
    const next = new URLSearchParams(params);
    next.set("tab", key);
    if (key !== "users") next.delete("user");
    setParams(next, { replace: true });
  };

  return (
    <section className="container page-section admin-home">
      <div className="admin-top">
        <div className="page-intro">
          <div className="eyebrow">ADMIN WORKSPACE</div>
          <h1>Удирдлагын самбар</h1>
          <p>Хэрэглэгч, төлбөр, уншилт, сэтгэгдлийг нэг дороос удирдана.</p>
        </div>

        <div className="admin-top-actions" aria-hidden="true" />
      </div>

      <nav className="admin-tabs" aria-label="Админ цэс">
        <Link className="admin-tab admin-tab-catalog" to="/admin/catalog">
          <BookOpen size={15} /> Номын удирдлага
        </Link>
        {TABS.map(({ key, label, icon: Icon }) => (
          <button
            key={key}
            type="button"
            className={current === key ? "admin-tab active" : "admin-tab"}
            onClick={() => openTab(key)}
          >
            <Icon size={15} />
            {label}
          </button>
        ))}
      </nav>

      {current === "stats" && <DashboardPanel />}
      {current === "users" && <UsersPanel />}
      {current === "payments" && <PaymentsPanel />}
      {current === "reading" && <ReadingPanel />}
      {current === "reviews" && <ReviewsPanel />}
      {current === "coupons" && <CouponsPanel />}
    </section>
  );
}
