import { Alert, Card } from "react-bootstrap";
import { Link } from "react-router-dom";
import { useLanguage } from "../i18n";

export default function ProjectOverview({ projects, unavailable = false }) {
  const { t } = useLanguage();

  return (
    <Card as="section" aria-label={t("Projects")} className="app-card h-100">
      <Card.Body>
        <div className="d-flex justify-content-between align-items-baseline gap-2 mb-2 flex-wrap">
          <h2 className="h5 mb-0">{t("Projects")}</h2>
          <Link to="/projects">{t("View all projects")}</Link>
        </div>
        {unavailable ? (
          <Alert variant="warning" className="mb-0">{t("Could not load projects.")}</Alert>
        ) : !projects ? (
          <p className="text-muted mb-0" role="status">{t("Loading projects...")}</p>
        ) : projects.length === 0 ? (
          <p className="text-muted mb-0">{t("No projects available yet.")}</p>
        ) : (
          <ul className="list-unstyled mb-0">
            {projects.map(project => (
              <li key={project.id} className="d-flex justify-content-between align-items-baseline flex-wrap gap-1 border-top py-2">
                <Link to={`/projects/${project.id}`} className="fw-semibold" translate="no">{project.name}</Link>
                <span className="small text-muted">
                  <span translate="no">{project.code}</span>
                  {project.sample_count != null && <> · {t(`${project.sample_count} ${project.sample_count === 1 ? "sample" : "samples"}`)}</>}
                </span>
              </li>
            ))}
          </ul>
        )}
      </Card.Body>
    </Card>
  );
}
