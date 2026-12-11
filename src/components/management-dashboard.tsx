import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { notFound } from "next/navigation";
import {
  getManagementSection,
  managementDashboards,
  type ManagementArea,
} from "@/lib/management-dashboards";

export function ManagementDashboard({
  area,
  sectionSlug = "",
}: {
  area: ManagementArea;
  sectionSlug?: string;
}) {
  const config = managementDashboards[area];
  const section = getManagementSection(area, sectionSlug);
  if (!section) notFound();

  const SectionIcon = section.icon;
  const isOverview = sectionSlug === "";

  return (
    <div className={`page-content service-dashboard service-dashboard-${config.accent} management-dashboard`}>
      <div className="page-heading service-page-heading">
        <div>
          <p className="eyebrow">SpaciMore / {config.category}</p>
          <div className="service-title">
            <span className="service-title-icon" aria-hidden="true"><SectionIcon size={24} strokeWidth={1.8} /></span>
            <h1>{isOverview ? config.title : section.label}</h1>
          </div>
          <p className="page-description">{isOverview ? config.description : section.description}</p>
        </div>
        <div className="service-heading-actions">
          <span className="service-status"><span aria-hidden="true" /> UI-only workspace</span>
        </div>
      </div>

      {isOverview ? (
        <>
          <section aria-labelledby={`${area}-overview-title`} className="overview-section">
            <div className="overview-section-heading">
              <div>
                <h2 id={`${area}-overview-title`}>{config.title} overview</h2>
                <p>This standalone workspace is not connected to Marketplace or live data.</p>
              </div>
            </div>
            <div className="metric-grid service-metric-grid">
              {config.metrics.map(({ icon: Icon, label, note, value }, index) => (
                <article className={`metric-card metric-card-${index % 5}`} key={label}>
                  <div className="metric-card-top">
                    <h3>{label}</h3>
                    <span className="metric-icon" aria-hidden="true"><Icon size={20} strokeWidth={1.8} /></span>
                  </div>
                  <p className="metric-value">{value}</p>
                  <p className="metric-note">{note}</p>
                </article>
              ))}
            </div>
          </section>

          <section aria-labelledby={`${area}-sections-title`} className="management-sections">
            <div className="overview-section-heading">
              <div>
                <h2 id={`${area}-sections-title`}>Workspace areas</h2>
                <p>Choose an area to open its management workspace.</p>
              </div>
            </div>
            <div className="management-section-grid">
              {config.sections.slice(1).map(({ description, href, icon: Icon, label }) => (
                <Link className="management-section-card" href={href} key={href}>
                  <span className="management-section-icon" aria-hidden="true"><Icon size={20} strokeWidth={1.8} /></span>
                  <span className="management-section-copy">
                    <strong>{label}</strong>
                    <span>{description}</span>
                  </span>
                  <ArrowUpRight aria-hidden="true" className="management-section-arrow" size={17} />
                </Link>
              ))}
            </div>
          </section>
        </>
      ) : (
        <section aria-labelledby={`${area}-${section.slug}-workspace-title`} className="panel service-queue-panel management-workspace-panel">
          <div className="panel-heading">
            <div>
              <h2 id={`${area}-${section.slug}-workspace-title`}>{section.label} workspace</h2>
              <p>{section.description}</p>
            </div>
            <span className="service-demo-label">UI preview</span>
          </div>
          <div className="service-empty-state">
            <span className="service-empty-icon" aria-hidden="true"><SectionIcon size={22} /></span>
            <h3>No {section.label.toLowerCase()} to display yet</h3>
            <p>This standalone workspace is UI-only and is not connected to Marketplace data.</p>
          </div>
        </section>
      )}
    </div>
  );
}
