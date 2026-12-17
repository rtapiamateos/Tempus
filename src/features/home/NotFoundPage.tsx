import { Link } from "react-router-dom";
import { useI18n } from "@/i18n";
import { EmptyState } from "@/components/EmptyState";

export function NotFoundPage() {
  const { t } = useI18n();
  return (
    <EmptyState
      illustration="error-404"
      title={t.errors.notFoundTitle}
      text={t.errors.notFoundText}
      action={
        <Link to="/" className="btn btn--primary">
          {t.nav.home}
        </Link>
      }
    />
  );
}
