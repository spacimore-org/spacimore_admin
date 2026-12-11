import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { notFound } from "next/navigation";
import {
  getManagementSection,
  managementDashboards,
} from "@/lib/management-dashboards";

const config = managementDashboards["system-settings"];

export function SystemSettingsDashboard({ sectionSlug = "" }: { sectionSlug?: string }) {
  const section = getManagementSection("system-settings", sectionSlug);
  if (!section) notFound();

  const Icon = section.icon;
  const isOverview = sectionSlug === "";

  return (
    <div className="page-content service-dashboard service-dashboard-slate management-dashboard">
      <div className="page-heading service-page-heading">
        <div>
          <p className="eyebrow">SpaciMore / {config.category}</p>
          <div className="service-title">
            <span className="service-title-icon" aria-hidden="true"><Icon size={24} strokeWidth={1.8} /></span>
            <h1>{section.label}</h1>
          </div>
          <p className="page-description">{isOverview ? config.description : section.description}</p>
        </div>
        <div className="service-heading-actions">
          <span className="service-status"><span aria-hidden="true" /> UI-only workspace</span>
        </div>
      </div>

      {isOverview ? (
        <>
          <section aria-labelledby="system-settings-overview-title" className="overview-section">
            <div className="overview-section-heading">
              <div>
                <h2 id="system-settings-overview-title">Platform Overview</h2>
                <p>Settings are shown as UI previews; changes are not saved until platform configuration is connected.</p>
              </div>
            </div>
            <div className="metric-grid service-metric-grid">
              {config.metrics.map(({ icon: MetricIcon, label, note, value }, index) => (
                <article className={`metric-card metric-card-${index % 5}`} key={label}>
                  <div className="metric-card-top">
                    <h3>{label}</h3>
                    <span className="metric-icon" aria-hidden="true"><MetricIcon size={20} strokeWidth={1.8} /></span>
                  </div>
                  <p className="metric-value">{value}</p>
                  <p className="metric-note">{note}</p>
                </article>
              ))}
            </div>
          </section>

          <section aria-labelledby="system-settings-areas-title" className="management-sections">
            <div className="overview-section-heading">
              <div>
                <h2 id="system-settings-areas-title">Settings areas</h2>
                <p>Choose an area to review its web, mobile or shared configuration preview.</p>
              </div>
            </div>
            <div className="management-section-grid">
              {config.sections.slice(1).map(({ description, href, icon: SectionIcon, label }) => (
                <Link className="management-section-card" href={href} key={href}>
                  <span className="management-section-icon" aria-hidden="true"><SectionIcon size={20} strokeWidth={1.8} /></span>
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
        <section aria-labelledby={`system-settings-${section.slug}-title`} className="panel service-queue-panel management-workspace-panel">
          <div className="panel-heading">
            <div>
              <h2 id={`system-settings-${section.slug}-title`}>{section.label}</h2>
              <p>{section.description}</p>
            </div>
            <span className="service-demo-label">Preview only · changes not saved</span>
          </div>
          <div className="system-settings-preview-list">
            {section.previewItems?.map((item) => (
              <div className="system-settings-preview-row" key={item}>
                <div>
                  <strong>{item}</strong>
                  <span>{section.scope} configuration</span>
                </div>
                <span className="system-settings-preview-value">Not configured</span>
                <button aria-disabled="true" className="service-outline-button" disabled type="button">Configure</button>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
